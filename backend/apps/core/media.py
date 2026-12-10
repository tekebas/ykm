"""Görsel temsilinin tek kaynağı (API → Next.js).

URL, depolamanın verdiği gibi döner:
* S3/CDN (canlı önerisi): mutlak, herkese açık adres → Next.js `CMS_MEDIA_HOST` ile izin verir.
* Dosya sistemi (yerel, docker, tek sunucu): göreli `/media/...` → Next.js aynı origin'den sunar ve
  `/media/*` isteğini `CMS_API_URL`'ye yönlendirir (next.config.ts `rewrites`).

Eskiden `full_url` (WAGTAILADMIN_BASE_URL + yol) dönüyordu; docker'da bu `http://localhost:8000`
demekti ve frontend konteyneri kendi localhost'una gidip görselleri kırıyordu.
"""


def rendition_rep(image, spec: str) -> dict | None:
    if not image:
        return None
    r = image.get_rendition(spec)
    return {"url": r.url, "width": r.width, "height": r.height, "alt": image.title}
