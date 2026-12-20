"""Çok dilli içerik yardımcıları (Wagtail i18n). Türkçe ana dildir; çeviriler aynı ağacın kopyalarıdır."""

from wagtail.models import Locale


def default_locale_id() -> int:
    """Ana dil (Türkçe) Locale kimliği. İçerik komutları yalnız Türkçe ağaçta çalışır; çeviriler
    `sync_translations` ile güncellenir."""
    return Locale.get_default().pk


def locale_for(code: str | None) -> Locale:
    """Dil kodu (tr/en/ar) → Locale; tanınmayan/boş kod ana dile düşer."""
    if code:
        found = Locale.objects.filter(language_code=code).first()
        if found:
            return found
    return Locale.get_default()
