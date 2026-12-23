#!/usr/bin/env python3
"""Yatay 16:9 çizimi dikey 608x1080 filme çevirir: binanın tamamı ekrana sığar, gökyüzü yukarı doğru uzar,
alt kısım sayfanın lacivertine erir (proje künyesi orada durur). build_hero_film.sh çağırır.

Kullanım: hero_film_still.py çizim.jpg çıktı.mp4 merkez_x bina_genişliği saniye yön(in|out)
merkez_x ve bina_genişliği çizim genişliğine oran (0-1).
"""
import subprocess
import sys

import numpy as np
from PIL import Image, ImageFilter

W, H, FPS = 608, 1080, 24
SAFE = 484  # 390x844 telefonda görünen genişlik (kenar payı düşülmüş)
TOP = 200  # menü ve bölüm adının altı
NIGHT = np.array([0x0A, 0x0F, 0x2E], np.float32)  # --navy-950

src, out, cx, bw, secs, way = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:6]), sys.argv[6]
img = Image.open(src).convert("RGB")
img = img.resize((2400, round(2400 * img.height / img.width)), Image.LANCZOS)
fit = SAFE / (bw * img.width)  # en yakın karede bile bina ekrana sığar
n = round(secs * FPS)
ff = subprocess.Popen(
    ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
     "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "10", "-preset", "veryfast",
     "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", out],
    stdin=subprocess.PIPE,
)


def edge(row: np.ndarray) -> np.ndarray:
    """Kenar satırının yumuşatılmış rengi: uzatılan alanda çizgi oluşmasın."""
    strip = Image.fromarray(row.mean(0, keepdims=True).astype(np.uint8)).resize((W, 8))
    return np.asarray(strip.filter(ImageFilter.GaussianBlur(40)), np.float32)[4]


for i in range(n):
    t = i / (n - 1)
    zoom = fit * (0.93 + 0.07 * (t if way == "in" else 1 - t))
    band_h = int(img.height * zoom)
    k = 1 / zoom
    band = np.asarray(img.transform((W, band_h), Image.AFFINE, (k, 0, cx * img.width - W / 2 * k, 0, k, 0), Image.BICUBIC), np.uint8)
    frame = np.empty((H, W, 3), np.float32)
    frame[:TOP] = edge(band[1:7])
    frame[TOP : TOP + band_h] = band
    # üst dikiş: ilk satırlar uzatılan gökyüzünden yumuşakça ayrılır
    a = np.linspace(0, 1, 18, dtype=np.float32)[:, None, None]
    frame[TOP : TOP + 18] = frame[TOP - 1] * (1 - a) + frame[TOP : TOP + 18] * a
    # gökyüzü yukarı doğru koyulaşır: beyaz menü yazısı okunur
    sky = np.clip(1 - np.arange(TOP + 60) / (TOP + 60), 0, 1).astype(np.float32)[:, None, None] * 0.55
    frame[: TOP + 60] = frame[: TOP + 60] * (1 - sky) + np.array([70, 80, 112], np.float32) * sky
    end = TOP + band_h
    frame[end:] = edge(band[-7:-1])
    f = np.clip((np.arange(H) - (end - 130)) / 210, 0, 1).astype(np.float32)[:, None, None]
    f = f * f * (3 - 2 * f)
    frame = frame * (1 - f) + NIGHT * f
    ff.stdin.write(frame.astype(np.uint8).tobytes())
ff.stdin.close()
sys.exit(ff.wait())
