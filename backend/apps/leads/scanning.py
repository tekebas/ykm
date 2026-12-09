"""Yüklenen eklerin güvenlik işlemleri: ClamAV (clamd INSTREAM) taraması ve görsellerden EXIF/GPS temizliği.

Harici kütüphane yok: clamd protokolü birkaç satır. Pillow zaten Wagtail bağımlılığı.
"""

import socket
import struct
from dataclasses import dataclass
from io import BytesIO

from django.conf import settings
from PIL import Image, ImageOps, UnidentifiedImageError

CHUNK = 64 * 1024
# Küçük bir dosyanın dev bir görsele açılmasını (decompression bomb) engelle: ~50 MP yeterli
MAX_IMAGE_PIXELS = 50_000_000


class ScannerUnavailable(RuntimeError):
    """clamd'ye ulaşılamadı ya da yanıt anlaşılamadı → görev yeniden denenir, ek 'bekliyor' kalır."""


@dataclass
class ScanResult:
    clean: bool
    signature: str = ""


def clamav_configured() -> bool:
    return bool(settings.CLAMAV_HOST)


def clamav_scan(data: bytes) -> ScanResult:
    if not clamav_configured():
        raise ScannerUnavailable("CLAMAV_HOST tanımlı değil")
    try:
        with socket.create_connection((settings.CLAMAV_HOST, settings.CLAMAV_PORT), settings.CLAMAV_TIMEOUT) as s:
            s.sendall(b"zINSTREAM\0")
            for i in range(0, len(data), CHUNK):
                part = data[i : i + CHUNK]
                s.sendall(struct.pack("!L", len(part)) + part)
            s.sendall(struct.pack("!L", 0))
            resp = b""
            while not resp.endswith(b"\0"):
                buf = s.recv(4096)
                if not buf:
                    break
                resp += buf
    except OSError as e:
        raise ScannerUnavailable(f"clamd bağlantı hatası: {e}") from e

    text = resp.rstrip(b"\0").decode(errors="replace").strip()
    # Biçim: "stream: OK" | "stream: Eicar-Signature FOUND" | "INSTREAM size limit exceeded. ERROR"
    if text.endswith(" OK"):
        return ScanResult(clean=True)
    if text.endswith(" FOUND"):
        sig = text.split(":", 1)[-1].removesuffix(" FOUND").strip()
        return ScanResult(clean=False, signature=sig[:120])
    raise ScannerUnavailable(f"clamd beklenmeyen yanıt: {text[:200]}")


class ImageRejected(ValueError):
    pass


STRIPPABLE = {"image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WEBP"}


def strip_image_metadata(data: bytes, mime: str) -> bytes:
    """Görseli yeniden kodlar: EXIF (GPS, cihaz, tarih) ve metin parçaları atılır; yönlendirme piksele uygulanır.
    Renk profili (ICC) kişisel veri olmadığı için korunur."""
    fmt = STRIPPABLE[mime]
    Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS
    try:
        with Image.open(BytesIO(data)) as src:
            src.load()
            img = ImageOps.exif_transpose(src) or src
            icc = src.info.get("icc_profile")
            clean = img.copy()
    except (UnidentifiedImageError, Image.DecompressionBombError, Image.DecompressionBombWarning, OSError) as e:
        raise ImageRejected(str(e)) from e

    clean.info = {}  # Pillow bazı biçimlerde im.info'daki exif'i yazar; tamamen boşalt
    opts: dict = {"icc_profile": icc} if icc else {}
    if fmt == "JPEG":
        if clean.mode not in ("RGB", "L", "CMYK"):
            clean = clean.convert("RGB")
        opts.update(quality=90, optimize=True)
    elif fmt == "WEBP":
        opts.update(quality=90)
    out = BytesIO()
    clean.save(out, fmt, **opts)
    return out.getvalue()
