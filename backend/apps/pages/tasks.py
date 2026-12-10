import json
import logging
import urllib.request

from django.conf import settings
from huey.contrib.djhuey import task

log = logging.getLogger(__name__)


@task(retries=3, retry_delay=10)
def revalidate_frontend(path: str, tags: list[str]):
    if not settings.FRONTEND_REVALIDATE_SECRET:
        log.info("Revalidate atlandı (secret yok): %s", path)
        return
    body = json.dumps({"paths": [path], "tags": tags}).encode()
    req = urllib.request.Request(  # noqa: S310 (URL ayardan gelir, http/https)
        f"{settings.FRONTEND_INTERNAL_URL}/api/revalidate/",
        data=body,
        method="POST",
        headers={"Content-Type": "application/json", "x-revalidate-secret": settings.FRONTEND_REVALIDATE_SECRET},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:  # noqa: S310
        log.info("Revalidate %s -> %s", path, resp.status)
