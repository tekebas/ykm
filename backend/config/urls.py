from django.conf import settings
from django.conf.urls.i18n import i18n_patterns
from django.urls import include, path
from wagtail import urls as wagtail_urls
from wagtail.admin import urls as wagtailadmin_urls
from wagtail.documents import urls as wagtaildocs_urls

from apps.core import views as core_views

from .api import api_router

urlpatterns = [
    path("healthz", core_views.healthz),
    path("robots.txt", core_views.robots_txt),
    path("cms/", include(wagtailadmin_urls)),
    path("documents/", include(wagtaildocs_urls)),
    path("api/v2/", api_router.urls),
    path("api/v1/", include("apps.core.api_urls")),
    path("api/v1/", include("apps.locations.urls")),
    path("api/v1/", include("apps.leads.urls")),
    path("api/v1/", include("apps.zoning.urls")),
]

if settings.SERVE_MEDIA:
    # Dosya sistemi deposunda CMS görselleri (yerel/docker/tek sunucu). Rendition adları içerik
    # değişince değiştiği için uzun önbellek güvenli. S3/CDN kullanılıyorsa SERVE_MEDIA kapalı kalır.
    # Yalnız rendition'lar (images/): orijinaller (EXIF taşıyabilir) ve belgeler (yetki kontrolü
    # /documents/ görünümünde) doğrudan dosya yolundan sunulmaz.
    from django.urls import re_path

    urlpatterns += [re_path(r"^media/(?P<path>images/.+)$", core_views.media)]

# Headless: Wagtail sayfa URL'leri yalnız önizleme/yönlendirme için; site Next.js'te. Dil öneki Next.js
# adresleriyle birebir: Türkçe öneksiz (/hakkimizda/), çeviriler /en/..., /ar/... (Page.get_url_parts).
urlpatterns += i18n_patterns(path("", include(wagtail_urls)), prefix_default_language=False)
