"""Özel (private) S3 bucket'ı için imzalı POST/GET yardımcıları."""

from functools import lru_cache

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


def download_url(key: str, filename: str, expires: int = 300) -> str:
    return _client().generate_presigned_url(
        "get_object",
        Params={
            "Bucket": settings.S3_PRIVATE_BUCKET,
            "Key": key,
            "ResponseContentDisposition": f'attachment; filename="{filename}"',
        },
        ExpiresIn=expires,
    )
