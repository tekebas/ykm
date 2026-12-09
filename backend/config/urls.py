from django.conf import settings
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
]

if settings.DEBUG:
    from django.conf.urls.static import static

    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Headless: Wagtail sayfa URL'leri yalnız önizleme/yönlendirme için; site Next.js'te.
urlpatterns += [path("", include(wagtail_urls))]
