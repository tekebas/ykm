from django.conf import settings
from django.db import connection
from django.http import HttpResponse, JsonResponse
from django.views.decorators.cache import cache_control
from django.views.decorators.http import require_GET, require_safe
from django.views.static import serve


@require_GET
def healthz(request):
    with connection.cursor() as cur:
        cur.execute("SELECT 1")
    return JsonResponse({"status": "ok"})


@require_GET
@cache_control(max_age=86400, public=True)
def robots_txt(request):
    # Backend alan adı (api./cms.) tamamen kapalı; public robots.txt Next.js'te.
    return HttpResponse("User-agent: *\nDisallow: /\n", content_type="text/plain")


@require_safe
def media(request, path):
    """Yalnız SERVE_MEDIA açıkken bağlanır. Teklif ekleri burada DEĞİL: ayrı özel bucket'ta."""
    response = serve(request, path, document_root=settings.MEDIA_ROOT)
    response["Cache-Control"] = "public, max-age=31536000, immutable"
    response["X-Content-Type-Options"] = "nosniff"
    return response
