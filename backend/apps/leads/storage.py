"""Özel (private) S3 bucket'ı için imzalı POST/GET yardımcıları."""

import re
import unicodedata
from functools import lru_cache
from urllib.parse import quote

from django.conf import settings


class StorageNotConfigured(RuntimeError):
    pass


@lru_cache(maxsize=1)
def _client():
    if not settings.S3_PRIVATE_BUCKET:
        raise StorageNotConfigured("Özel dosya deposu yapılandırılmamış (S3_BUCKET).")
    import boto3

    opts = settings.STORAGES["leads_private"]["OPTIONS"]
    return boto3.client(
        "s3",
        endpoint_url=opts["endpoint_url"],
        region_name=opts["region_name"],
        aws_access_key_id=opts["access_key"],
        aws_secret_access_key=opts["secret_key"],
    )


def presigned_post(key: str, content_type: str, max_bytes: int, expires: int = 600) -> dict:
    return _client().generate_presigned_post(
        Bucket=settings.S3_PRIVATE_BUCKET,
        Key=key,
        Fields={"Content-Type": content_type},
        Conditions=[{"Content-Type": content_type}, ["content-length-range", 1, max_bytes]],
        ExpiresIn=expires,
    )


def head(key: str) -> dict:
    return _client().head_object(Bucket=settings.S3_PRIVATE_BUCKET, Key=key)


def read_head_bytes(key: str, n: int = 2048) -> bytes:
    obj = _client().get_object(Bucket=settings.S3_PRIVATE_BUCKET, Key=key, Range=f"bytes=0-{n - 1}")
    return obj["Body"].read()


def get_bytes(key: str) -> bytes:
    """Tüm nesneyi belleğe alır. Dosyalar en fazla MAX_FILE_BYTES (15 MB) olduğu için güvenli."""
    return _client().get_object(Bucket=settings.S3_PRIVATE_BUCKET, Key=key)["Body"].read()


def put_bytes(key: str, data: bytes, content_type: str) -> None:
    _client().put_object(Bucket=settings.S3_PRIVATE_BUCKET, Key=key, Body=data, ContentType=content_type)


def delete(key: str) -> None:
    _client().delete_object(Bucket=settings.S3_PRIVATE_BUCKET, Key=key)


def content_disposition(filename: str) -> str:
    """Kullanıcının verdiği dosya adı başlığa güvenli girer (tırnak/CRLF enjeksiyonu yok)."""
    name = re.sub(r"[\x00-\x1f\x7f\"\\/;]", "_", filename).strip() or "dosya"
    ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode() or "dosya"
    return f"attachment; filename=\"{ascii_name}\"; filename*=UTF-8''{quote(name)}"


def download_url(key: str, filename: str, expires: int = 300) -> str:
    return _client().generate_presigned_url(
        "get_object",
        Params={
            "Bucket": settings.S3_PRIVATE_BUCKET,
            "Key": key,
            "ResponseContentDisposition": content_disposition(filename),
        },
        ExpiresIn=expires,
    )
