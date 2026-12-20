from rest_framework import serializers
from wagtail.rich_text import expand_db_html

from apps.core.media import rendition_rep


class ActiveStreamField(serializers.Field):
    """StreamField'ı API'ye verirken editörün pasife aldığı blokları çıkarır."""

    def to_representation(self, value):
        # Bloklar sayfanın dilini bilsin (proje seçici ve ilçe listesi o dildeki sayfaları versin)
        page = getattr(self.parent, "instance", None)
        locale_id = getattr(page, "locale_id", None) if page is not None and not isinstance(page, list) else None
        context = {**self.context, "locale_id": locale_id}
        rep = value.stream_block.get_api_representation(value, context)
        return [b for b in rep if not (isinstance(b.get("value"), dict) and b["value"].get("is_active") is False)]


class ImageRenditionField(serializers.Field):
    """Görseli Next.js için hazır boyutlarla verir (next/image ayrıca AVIF/WebP'ye çevirir)."""

    def __init__(self, spec="fill-1200x630", **kwargs):
        self.spec = spec
        super().__init__(**kwargs)

    def to_representation(self, image):
        return rendition_rep(image, self.spec)


class DistrictRefField(serializers.Field):
    """İlçe + (yayındaysa) rehber yolu: proje sayfası rehbere iç link verebilsin."""

    def to_representation(self, d):
        if not d:
            return None
        from .models import localized_guide

        page = getattr(self.parent, "instance", None)
        locale_id = getattr(page, "locale_id", None) if page is not None and not isinstance(page, list) else None
        guide = localized_guide(d, locale_id)  # sayfanın dilindeki rehber
        parts = guide.get_url_parts() if guide is not None and guide.live else None
        return {"name": d.name, "slug": d.slug, "guide_path": parts[2] if parts else None}


class NeighbourhoodRefField(serializers.Field):
    def to_representation(self, n):
        return {"name": n.name, "slug": n.slug} if n else None


class RichTextAPIField(serializers.CharField):
    def to_representation(self, value):
        return expand_db_html(value or "")
