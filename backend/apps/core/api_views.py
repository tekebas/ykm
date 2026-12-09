from rest_framework.response import Response
from rest_framework.views import APIView

from apps.locations.models import District

from .models import OrganizationSettings


class SiteInfoView(APIView):
    """Next.js layout'u için: kurum bilgisi + hizmet ilçeleri (JSON-LD areaServed, llms.txt)."""

    def get(self, request):
        org = OrganizationSettings.load(request_or_site=request)
        districts = District.objects.filter(is_served=True).select_related("guide_page").order_by("name")
        served = []
        for d in districts:
            guide = getattr(d, "guide_page", None)
            parts = guide.get_url_parts() if guide is not None and guide.live else None
            # guide_path yalnız yayındaki rehber için dolu (taslak rehbere link verilmez)
            served.append({"name": d.name, "slug": d.slug, "guide_path": parts[2] if parts else None})
        serves_all = bool(served) and not District.objects.filter(is_served=False).exists()
        resp = Response({"organization": org.as_dict(), "served_districts": served, "serves_all_istanbul": serves_all})
        resp["Cache-Control"] = "public, max-age=300, stale-while-revalidate=3600"
        return resp


class PageIndexView(APIView):
    """Yayındaki tüm sayfaların düz listesi: sitemap.xml, llms.txt ve generateStaticParams için tek çağrı."""

    def get(self, request):
        from wagtail.models import Page, Site

        site = Site.find_for_request(request) or Site.objects.filter(is_default_site=True).first()
        if site is None:
            return Response([])
        pages = Page.objects.live().public().descendant_of(site.root_page, inclusive=True).specific().order_by("path")
        out = []
        for p in pages:
            parts = p.get_url_parts(request=request)
            if not parts:
                continue
            out.append(
                {
                    "id": p.pk,
                    "title": p.title,
                    "type": p.specific_class.__name__,
                    "path": parts[2],
                    "noindex": bool(getattr(p, "noindex", False)),
                    "search_description": p.search_description,
                    "lastmod": (getattr(p, "last_reviewed", None) or p.last_published_at or p.first_published_at),
                }
            )
        resp = Response(out)
        resp["Cache-Control"] = "public, max-age=300"
        return resp
