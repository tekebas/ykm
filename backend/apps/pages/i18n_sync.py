"""Türkçe sayfa ağacından İngilizce/Arapça çeviri sayfaları üretir ve günceller.

Çeviriler repo içindeki sözlüklerden gelir: ``apps/pages/content/i18n/``

    slugs.json          {"/hakkimizda/": "about-us", ...}   Türkçe yol (dil kökü hariç) → slug (en ve ar ortak)
    <dil>/*.json        {"<kimlik>": "Çeviri", ...}          kimlik = segment_id(Türkçe metin)
    source.json         {"<kimlik>": "Türkçe metin", ...}    çevirmen/denetim için kaynak (komut üretir)

Metin, değerin kendisi (düz metin ya da zengin metin HTML'i) üzerinden kimliklenir: Türkçe metin
değişirse kimlik değişir ve çeviri "eksik" görünür (eski çeviri sessizce yayında kalmaz).

Bir sayfanın her çevrilebilir metni (başlık, SEO alanları, metin alanları, zengin metin ve StreamField
içindeki her metin) sözlükte aranır. Eksik metin varsa sayfa Türkçe metinle YAYINLANMAZ: yeni çeviri
taslak kalır, var olan çeviri olduğu gibi bırakılır; eksikler raporlanır (``--export-missing``).
Metinsiz değerler (rakam, 3+1, tarih) olduğu gibi kopyalanır.
"""

from __future__ import annotations

import hashlib
import json
import re
from dataclasses import dataclass, field
from pathlib import Path

from django.db import models
from django.utils.text import slugify
from wagtail.fields import RichTextField, StreamField
from wagtail.models import Locale, Page

I18N_DIR = Path(__file__).resolve().parent / "content" / "i18n"

# Wagtail'in kendi alanları ve dil/ağaç bilgisi: çeviriye kopyalanmaz
PAGE_INTERNAL = {
    "id", "path", "depth", "numchild", "translation_key", "locale", "latest_revision", "live",
    "has_unpublished_changes",
    "first_published_at", "last_published_at", "live_revision", "go_live_at", "expire_at", "expired", "locked",
    "locked_at", "locked_by", "draft_title", "slug", "content_type", "url_path", "owner", "alias_of",
    "latest_revision_created_at", "page_ptr",
}  # fmt: skip
# Çevrilmeyen metin alanları (kod değerleri, adresler, yalnız panelde görünen notlar)
NON_TEXT_FIELDS = {"status", "delivery_type", "schema_type", "legal_kind", "review_status", "review_note", "video_url"}
# StreamField içinde çevrilmeyen anahtarlar: bağlantılar (Next.js dile göre çevirir), seçimler, kimlikler
NON_TEXT_KEYS = {"href", "anchor", "variant", "kind", "type", "id", "unit_type"}
HAS_LETTER = re.compile(r"[^\W\d_]", re.UNICODE)


def needs_translation(text: str) -> bool:
    """Harf içermeyen değerler (1.200+, 3+1, 2014–2015) çevrilmez."""
    return bool(text and text.strip() and HAS_LETTER.search(text))


def segment_id(text: str) -> str:
    """Türkçe metnin kısa, kararlı kimliği (baş/son boşluk önemsiz)."""
    return hashlib.sha1(text.strip().encode("utf-8"), usedforsecurity=False).hexdigest()[:12]


def load_dictionary(lang: str) -> dict:
    """slugs (tüm diller ortak, Arapça adresler de İngilizce slug kullanır) + segments (kimlik → çeviri)."""
    slugs_file = I18N_DIR / "slugs.json"
    slugs = json.loads(slugs_file.read_text(encoding="utf-8")) if slugs_file.exists() else {}
    from .content.i18n.districts import district_segments

    segments: dict[str, str] = district_segments(lang)  # ilçe rehberleri: şablondan üretilir
    for part in sorted((I18N_DIR / lang).glob("*.json")):
        segments.update(json.loads(part.read_text(encoding="utf-8")))
    return {"slugs": slugs, "segments": segments}


@dataclass
class Translator:
    segments: dict[str, str]
    missing: dict[str, set[str]] = field(default_factory=dict)  # metin → sayfa yolları
    misses: int = 0  # şu anki sayfada sözlükte bulunmayan metin sayısı
    _page: str = ""

    def text(self, value: str) -> str:
        if not isinstance(value, str) or not needs_translation(value):
            return value
        found = self.segments.get(segment_id(value))
        if found:
            return found
        self.missing.setdefault(value, set()).add(self._page)
        self.misses += 1
        return value

    def walk(self, value, key: str | None = None):
        """StreamField'ın ham JSON'u (get_prep_value) içinde her metni çevirir."""
        if isinstance(value, dict):
            return {k: (v if k in NON_TEXT_KEYS else self.walk(v, k)) for k, v in value.items()}
        if isinstance(value, list):
            return [self.walk(v, key) for v in value]
        if isinstance(value, str):
            return self.text(value)
        return value


def content_fields(model) -> list[models.Field]:
    """Sayfa tipine özgü + SEO alanları (Wagtail iç alanları hariç)."""
    out = []
    for f in model._meta.get_fields():
        if not getattr(f, "concrete", False) or f.name in PAGE_INTERNAL or f.auto_created:
            continue
        if f.model is Page and f.name not in {"title", "seo_title", "search_description", "show_in_menus"}:
            continue
        out.append(f)
    return out


def translated_values(src, tr: Translator) -> dict:
    """Kaynak sayfanın alan değerleri, metinler çevrilmiş olarak (alan adı → değer)."""
    values = {}
    for f in content_fields(type(src)):
        if isinstance(f, models.ForeignKey):
            values[f.attname] = getattr(src, f.attname)
            continue
        value = getattr(src, f.name)
        if isinstance(f, StreamField):
            raw = value.get_prep_value() if value is not None else []
            values[f.name] = tr.walk(raw)
        elif isinstance(f, RichTextField) or (
            isinstance(f, models.TextField | models.CharField) and f.name not in NON_TEXT_FIELDS
        ):
            values[f.name] = tr.text(value) if value else value
        else:
            values[f.name] = value
    return values


def tree_path(page, root) -> str:
    """Dil köküne göre yol: /hakkimizda/ (kök: /)."""
    return "/" + page.url_path[len(root.url_path) :]


@dataclass
class SyncResult:
    created: list[str] = field(default_factory=list)
    updated: list[str] = field(default_factory=list)
    drafts: list[str] = field(default_factory=list)  # eksik metin yüzünden yayınlanmayan
    unpublished: list[str] = field(default_factory=list)


def sync_locale(lang: str, *, site_root, publish: bool = True, dry_run: bool = False) -> tuple[SyncResult, Translator]:
    """Türkçe ağaçtaki her yayındaki sayfa için `lang` çevirisini oluştur/güncelle."""
    data = load_dictionary(lang)
    tr = Translator(segments=data["segments"])
    result = SyncResult()
    locale = Locale.objects.get(language_code=lang)
    source_root = site_root.specific
    pages = [source_root, *source_root.get_descendants().specific().order_by("path")]
    for src in pages:
        path = tree_path(src, source_root)
        tr._page, tr.misses = path, 0
        values = translated_values(src, tr)
        incomplete = tr.misses > 0
        existing = src.get_translation_or_none(locale)
        if not src.live:
            if existing is not None and existing.live and not dry_run:
                existing.specific.unpublish(log_action=False)
                result.unpublished.append(path)
            continue
        if dry_run:
            (result.updated if existing else result.created).append(path)
            if incomplete:
                result.drafts.append(path)
            continue
        if existing is None:
            parent_tr = src.get_parent().get_translation_or_none(locale) if src.depth > 2 else None
            if src.depth > 2 and parent_tr is None:
                result.drafts.append(path)  # üst sayfanın çevirisi yok (taslak bile değil)
                continue
            page = src.copy_for_translation(locale, copy_parents=False).specific
            (result.drafts if incomplete else result.created).append(path)
        else:
            page = existing.specific
            if incomplete:
                result.drafts.append(path)
                continue  # var olan çeviri eksik sözlükle bozulmasın
            result.updated.append(path)
        for name, value in values.items():
            setattr(page, name, value)
        slug = data["slugs"].get(path)
        if src.depth > 2:
            page.slug = slug or slugify(values.get("title") or src.slug) or src.slug
        page.draft_title = page.title
        page.save()
        revision = page.save_revision(log_action=False)
        if publish and not incomplete:
            revision.publish(log_action=False)
    return result, tr
