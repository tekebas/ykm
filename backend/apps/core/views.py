from django.db import connection
from django.http import HttpResponse, JsonResponse
from django.views.decorators.cache import cache_control
from django.views.decorators.http import require_GET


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
