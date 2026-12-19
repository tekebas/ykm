"""IndexNow: yayınlanan/değişen sayfayı Bing, Yandex, Seznam ve Naver'a anında bildirir.

ChatGPT arama ve Copilot yanıtları büyük ölçüde Bing dizinine dayanır; yeni bilgi bankası maddesi ya da
proje haftalarca taranmayı beklemesin diye (GEO). Google IndexNow kullanmaz; onun için sitemap yeterli.

Anahtar gizli değildir (protokol gereği sitede açık dosyadır): frontend/public/<anahtar>.txt.
Yalnız indekslenebilir canlı sitede (SITE_ENV=production ya da SITE_INDEXABLE=1) ve https adreste çalışır.
"""

import json
import logging
import os
import urllib.request
from urllib.parse import urlsplit

from django.conf import settings
from huey.contrib.djhuey import task

log = logging.getLogger(__name__)

INDEXNOW_KEY = "6d1c78035d1d77242605044b94775145"
ENDPOINT = "https://api.indexnow.org/indexnow"
MAX_URLS = 10_000  # protokol sınırı (tek istek)


def enabled() -> bool:
    indexable = os.environ.get("SITE_ENV") == "production" or os.environ.get("SITE_INDEXABLE") == "1"
    return indexable and settings.FRONTEND_URL.startswith("https://") and not settings.DEBUG


def payload(urls: list[str]) -> dict:
    """Yalnız sitenin kendi alan adındaki adresler gönderilir (protokol: tek host)."""
    base = settings.FRONTEND_URL
    host = urlsplit(base).hostname
    own = [u for u in dict.fromkeys(urls) if urlsplit(u).hostname == host][:MAX_URLS]
    return {"host": host, "key": INDEXNOW_KEY, "keyLocation": f"{base}/{INDEXNOW_KEY}.txt", "urlList": own}


def send(urls: list[str]) -> int | None:
    """Bildirimi gönderir; HTTP durum kodunu döner (200/202 başarılı). Kapalıysa ya da adres yoksa None."""
    body = payload(urls)
    if not enabled() or not body["urlList"]:
        log.info("IndexNow atlandı (%s adres, açık=%s)", len(body["urlList"]), enabled())
        return None
    req = urllib.request.Request(  # noqa: S310 (sabit https uç noktası)
        ENDPOINT,
        data=json.dumps(body).encode(),
        method="POST",
        headers={"Content-Type": "application/json; charset=utf-8"},
    )
    with urllib.request.urlopen(req, timeout=15) as resp:  # noqa: S310
        log.info("IndexNow %s adres -> %s", len(body["urlList"]), resp.status)
        return resp.status


@task(retries=2, retry_delay=60)
def notify(urls: list[str]):
    send(urls)
