import logging

from rest_framework.response import Response
from rest_framework.views import APIView

from apps.locations.models import District

from .i18n import locale_for
from .models import OrganizationSettings

logger = logging.getLogger(__name__)


def _request_locale(request):
    """`?locale=en` → Locale (yoksa ana dil)."""
    return locale_for(request.query_params.get("locale"))


class SiteInfoView(APIView):
    """Next.js layout'u için: kurum bilgisi + hizmet ilçeleri (JSON-LD areaServed, llms.txt)."""

    def get(self, request):
        from apps.pages.models import localized_guide

        org = OrganizationSettings.load(request_or_site=request)
        locale = _request_locale(request)
        districts = District.objects.filter(is_served=True).prefetch_related("guide_pages").order_by("name")
        served = []
        for d in districts:
            guide = localized_guide(d, locale.pk)
            parts = guide.get_url_parts() if guide is not None and guide.live else None
            # guide_path yalnız yayındaki rehber için dolu (taslak rehbere link verilmez)
            served.append({"name": d.name, "slug": d.slug, "guide_path": parts[2] if parts else None})
        serves_all = bool(served) and not District.objects.filter(is_served=False).exists()
        resp = Response({"organization": org.as_dict(), "served_districts": served, "serves_all_istanbul": serves_all})
        resp["Cache-Control"] = "public, max-age=300, stale-while-revalidate=3600"
        return resp


def _live_pages(request, locale=None):
    """Sitedeki yayında ve herkese açık sayfalar (ağaç sırasıyla), her biri için Next.js yolu.

    Tüm dillerin ağaçları (ana sayfanın çevirileri kök); `locale` verilirse yalnız o dil.
    """
    from django.db.models import Q
    from wagtail.models import Page, Site

    site = Site.find_for_request(request) or Site.objects.filter(is_default_site=True).first()
    if site is None:
        return
    roots = site.root_page.get_translations(inclusive=True)
    if locale is not None:
        roots = roots.filter(locale=locale)
    tree = Q()
    for root in roots:
        tree |= Q(path__startswith=root.path)
    if not tree:
        return
    pages = Page.objects.live().public().filter(tree).specific().order_by("path")
    for p in pages:
        parts = p.get_url_parts(request=request)
        if parts:
            yield p, parts[2]


def _noindex(p) -> bool:
    return bool(getattr(p, "effective_noindex", getattr(p, "noindex", False)))


def _lastmod(p):
    return getattr(p, "last_reviewed", None) or p.last_published_at or p.first_published_at


def _page_images(p) -> list[str]:
    """Image sitemap için sayfanın içerik görselleri (proje: kapak, galeri, kat planları). Tekrarlar atılır."""
    from apps.pages.models import ProjectPage

    if not isinstance(p, ProjectPage) or getattr(p, "is_demo", False):
        return []
    imgs = [p.cover_image]
    imgs += [i["image"] for b in p.gallery for i in b.value["images"]]
    imgs += [b.value["image"] for b in p.floor_plans]
    seen, out = set(), []
    for im in imgs:
        if im is None or im.pk in seen:
            continue
        seen.add(im.pk)
        try:
            out.append(im.get_rendition("max-1600x1600").url)
        except Exception:  # bozuk/eksik dosya sitemap'i düşürmesin
            logger.warning("Sitemap görseli atlandı: image %s", im.pk, exc_info=True)
    return out


def _page_video(p) -> dict | None:
    """Video sitemap ve llms.txt için proje tanıtım filmi. Kapaksız film yazılmaz (Google zorunlu tutar)."""
    from apps.pages.models import ProjectPage

    if not isinstance(p, ProjectPage) or getattr(p, "is_demo", False) or not p.video_url or not p.cover_image:
        return None
    try:
        thumbnail = p.cover_image.get_rendition("max-1600x1600").url
    except Exception:  # bozuk/eksik dosya sitemap'i düşürmesin
        logger.warning("Sitemap videosu atlandı: sayfa %s", p.pk, exc_info=True)
        return None
    return {
        "url": p.video_url,
        "thumbnail": thumbnail,
        "description": p.summary,
        "published": p.first_published_at,
    }


def _project_facts(p) -> dict | None:
    from apps.pages.models import ProjectPage

    if not isinstance(p, ProjectPage):
        return None
    return {
        "district": p.district.name if p.district_id else None,
        "status": p.get_status_display() if p.status else None,
        "unit_count": p.unit_count,
        "plan_count": len(p.floor_plans),
    }


class PageIndexView(APIView):
    """Yayındaki tüm sayfaların düz listesi: sitemap.xml, llms.txt ve generateStaticParams için tek çağrı.

    noindex sayfalar da listelenir (generateStaticParams onları da üretir); sitemap/llms.txt süzer.
    """

    def get(self, request):
        out = [
            {
                "id": p.pk,
                "title": p.title,
                "type": p.specific_class.__name__,
                "path": path,
                # hreflang / dil seçici: aynı translation_key'li sayfalar birbirinin çevirisidir
                "locale": _lang(p),
                "translation_key": str(p.translation_key),
                "noindex": _noindex(p),
                "search_description": p.search_description,
                "lastmod": _lastmod(p),
                "images": _page_images(p),
                "video": _page_video(p),
                "project": _project_facts(p),
            }
            for p, path in _live_pages(request, _locale_param(request))
        ]
        resp = Response(out)
        resp["Cache-Control"] = "public, max-age=300"
        return resp


def _lang(page) -> str:
    """Sayfanın dil kodu (Locale tablosu birkaç satır; sorgu başına tekrar okunmasın)."""
    from wagtail.models import Locale

    codes = getattr(_lang, "_codes", None)
    if codes is None or page.locale_id not in codes:
        codes = dict(Locale.objects.values_list("pk", "language_code"))
        _lang._codes = codes
    return codes.get(page.locale_id, "tr")


def _locale_param(request):
    """`?locale=` verilmişse o dil, yoksa tüm diller (None)."""
    code = request.query_params.get("locale")
    return locale_for(code) if code else None


class LlmsFullView(APIView):
    """/llms-full.txt için: indekslenebilir her sayfanın görünen içeriği Markdown olarak.

    Temsili projeler ve noindex sayfalar hiç gönderilmez (uydurma içerik yapay zekâ yanıtlarına sızmasın).
    """

    def get(self, request):
        from apps.pages.llm_text import page_markdown

        out = [
            {
                "title": p.title,
                "type": p.specific_class.__name__,
                "path": path,
                "description": p.search_description,
                "lastmod": _lastmod(p),
                "markdown": page_markdown(p, _lang(p)),
            }
            for p, path in _live_pages(request, _request_locale(request))
            if not _noindex(p) and not getattr(p, "is_demo", False)
        ]
        resp = Response(out)
        resp["Cache-Control"] = "public, max-age=300"
        return resp
