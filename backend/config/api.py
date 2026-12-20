"""Wagtail v2 içerik API'si (headless). Next.js yalnız okur."""

from django.conf import settings
from django.http import Http404
from wagtail.api.v2.router import WagtailAPIRouter
from wagtail.api.v2.views import PagesAPIViewSet
from wagtail.documents.api.v2.views import DocumentsAPIViewSet
from wagtail.images.api.v2.views import ImagesAPIViewSet
from wagtail.models import Site


class LocalizedPagesAPIViewSet(PagesAPIViewSet):
    """`find?html_path=/en/projects/` → İngilizce ağacın kökünden yönlendirme.

    Türkçe adresler öneksizdir; çeviriler dil önekiyle başlar (Next.js adresleriyle birebir, bkz. urls.py).
    """

    def find_object(self, queryset, request):
        site = Site.find_for_request(request)
        path = request.GET.get("html_path")
        if path is None or site is None:
            return super().find_object(queryset, request)
        components = [c for c in path.split("/") if c]
        codes = {code for code, _ in settings.WAGTAIL_CONTENT_LANGUAGES} - {settings.LANGUAGE_CODE}
        root = site.root_page
        if components and components[0] in codes:
            root = root.get_translations().filter(locale__language_code=components[0]).first()
            components = components[1:]
            if root is None:
                return None
        try:
            page, _, _ = root.specific.route(request, components)
        except Http404:
            return None
        return page if queryset.filter(id=page.id).exists() else None


api_router = WagtailAPIRouter("wagtailapi")
api_router.register_endpoint("pages", LocalizedPagesAPIViewSet)
api_router.register_endpoint("images", ImagesAPIViewSet)
api_router.register_endpoint("documents", DocumentsAPIViewSet)
