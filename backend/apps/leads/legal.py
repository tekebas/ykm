"""Onaya bağlı hukuki metinlerin sürümlenmesi.

Akış: editör paneldeki "Hukuki metin" sayfasını (pages.LegalPage) yayınlar → sayfa sinyali
`publish_legal_text()` çağırır → metin değiştiyse yeni `LegalTextVersion` oluşur. Sihirbaz,
kullanıcıya gösterdiği sürümün parmak izini (SHA-256) gönderir; sunucu bunu yayındaki sürümle
karşılaştırır ve onay kaydına yazar. Böylece "kim, hangi metnin hangi hâline onay verdi" ispatlanır.
"""

import re

from django.db import transaction
from django.utils import timezone

from . import choices as c
from .models import LegalTextVersion, legal_text_hash

# Onay kaydına bağlanan türler. Çerez/gizlilik politikası bilgilendirmedir, onaya bağlanmaz.
CONSENT_KINDS = {c.LegalTextKind.AYDINLATMA, c.LegalTextKind.ACIK_RIZA_PAZARLAMA}


class LegalTextChanged(Exception):
    """Kullanıcının gördüğü metin, gönderim anında yayında olan metin değil."""

    def __init__(self, kind: str):
        self.kind = kind
        super().__init__(kind)


def _has_text(html: str) -> bool:
    return bool(re.sub(r"<[^>]+>|\s+", "", html or ""))


@transaction.atomic
def publish_legal_text(kind: str, body: str, source_page=None) -> LegalTextVersion | None:
    """Metin değiştiyse yeni sürüm açar; aynıysa yayındaki sürümü döner. Boş metin sürüm açmaz."""
    if kind not in CONSENT_KINDS or not _has_text(body):
        return None
    current = LegalTextVersion.current(kind)
    if current and current.content_hash == legal_text_hash(body):
        return current
    # Sürüm numarası: bu türdeki sayısal sürümlerin en büyüğü + 1 ("0-taslak" gibi eski etiketler sayılmaz)
    numbers = [
        int(v)
        for v in LegalTextVersion.objects.select_for_update().filter(kind=kind).values_list("version", flat=True)
        if v.isdigit()
    ]
    return LegalTextVersion.objects.create(
        kind=kind,
        version=str(max(numbers, default=0) + 1),
        body=body,
        published_at=timezone.now(),
        source_page=source_page,
    )


def current_versions() -> dict:
    """Sihirbaz ve hukuki sayfa için: tür → yayındaki sürüm özeti (yoksa None)."""
    out = {}
    for kind in (c.LegalTextKind.AYDINLATMA, c.LegalTextKind.ACIK_RIZA_PAZARLAMA):
        v = LegalTextVersion.current(kind)
        out[str(kind)] = version_summary(v)
    return out


def version_summary(v: LegalTextVersion | None) -> dict | None:
    if v is None:
        return None
    path = None
    page = v.source_page
    if page is not None and page.live:
        parts = page.get_url_parts()
        path = parts[2] if parts else None
    return {
        "version": v.version,
        "content_hash": v.content_hash,
        "published_at": v.published_at,
        "path": path,
    }
