#!/usr/bin/env python3
"""Ana sayfa vitrini için Bahçelievler filmi (sessiz, yazısız): masaüstü 16:9 ve telefon 9:16.

Akış: altın mimari çizgiler binayı kurar, çizim gerçek görünüme döner, pencereler yanar. Kamera geri çekilince bu
sahnenin gerçek kat planındaki bir dairenin içi olduğu anlaşılır; öteki dairelerde projenin başka köşeleri canlı oynar.
Kamera bir daireden avluya girer, bahçe ve bloklar cephenin dikey kolonları gibi açılan dilimlerle gelir.
Bütün planlar aynı aydınlık akşam rengine çekilir.

Gerekenler: ffmpeg, `pip install numpy opencv-python-headless pymupdf`
Kullanım: python3 scripts/build_hero_film.py "<BAHÇELİEVLER 2 klasörü>" [--taslak]
  klasörde: "YENİBOSNA 10645 PARSEL (1).mp4", "10645 render_6 - Photo.jpg", "10645 render_12 - Foto.jpg",
  "A2-A3 BLOK NORMAL KATLAR.pdf"
Özgün dosyalar repoda tutulmaz. Süre değişirse frontend/src/lib/hero-films.ts içindeki `seconds` güncellenir.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np
import pymupdf

FPS = 24
NIGHT = (46, 15, 10)  # --navy-950 (BGR)
GOLD = (124, 181, 214)  # --gold-400 (BGR)
SW, SH = 2400, 1350  # çizimlerin çalışma boyutu
SKY, FOOT = 1000, 1700  # telefonda gökyüzünün ve lacivert zeminin uzatma payı
SAFE = 484 / 608  # 390x844 telefonda 9:16 karenin görünen genişliği (kenar payı düşülmüş)
FADE = 20  # planlar arası geçiş (kare)

src = Path(sys.argv[1])
draft = "--taslak" in sys.argv
OUT = Path("/tmp") if draft else Path(__file__).resolve().parent.parent / "frontend/public/video"
WIDE, TALL = ((960, 540), (304, 540)) if draft else ((1920, 1080), (608, 1080))
tmp = Path(tempfile.mkdtemp())


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


# --- Renk: akşam. Nokta işlemi olduğundan LUT'a yazılır, ffmpeg uygular; yalnız ışık yayılması ayrı katman. ---
def write_luts():
    n = 33
    axis = np.linspace(0, 1, n)
    b, g, r = (a.ravel() for a in np.meshgrid(axis, axis, axis, indexing="ij"))  # .cube: kırmızı en hızlı
    rgb = np.stack([r, g, b], 1)
    luma = rgb @ [0.21, 0.72, 0.07]
    green = np.clip((g - np.maximum(r, b)) * 6, 0, 1)[:, None] * 0.55  # çizim yeşili kısılır
    rgb = rgb * (1 - green) + luma[:, None] * green * [0.75, 0.9, 0.95]
    warm = np.clip((r - b - 0.10) * 5, 0, 1) * np.clip((luma - 0.42) * 3.5, 0, 1)
    gr, br = g / (r + 1e-3), b / (r + 1e-3)
    warm *= 1 - np.maximum(np.clip((0.40 - br) * 8, 0, 1), np.clip((gr - 0.80) * 14, 0, 1) * np.clip((0.55 - br) * 8, 0, 1))  # doygun sarı pencere ışığı değildir (taksi, oyun parkı, palmiye)
    w = warm[:, None]
    dusk = np.clip(rgb, 0, 1) ** 0.94 * [0.95, 0.96, 1.0] + np.array([0.02, 0.028, 0.05]) * (1 - luma[:, None])
    lit = dusk * (1 - w) + np.clip(rgb * [1.22, 1.0, 0.72], 0, 1) * w
    for name, table in {"unlit": dusk, "lit": lit, "glow": lit * w * [1, 0.75, 0.45], "mask": np.repeat(w, 3, 1)}.items():
        rows = "\n".join("%.5f %.5f %.5f" % tuple(v) for v in np.clip(table, 0, 1))
        (tmp / f"{name}.cube").write_text(f"LUT_3D_SIZE {n}\n{rows}\n")


def graded(w, h):
    lut = lambda name: f"lut3d={tmp}/{name}.cube"  # noqa: E731
    return (
        f"scale={w}:{h}:flags=area,format=gbrp,split[a][b];[a]{lut('lit')}[a1];"
        f"[b]scale=iw/4:ih/4:flags=area,{lut('glow')},split[c][d];"
        f"[c]gblur=sigma={w / 420}[c1];[d]gblur=sigma={w / 100}[d1];[c1][d1]blend=all_mode=addition[e];"
        f"[e]scale={w}:{h}:flags=bilinear,format=gbrp[f];[a1][f]blend=all_mode=addition:all_opacity=0.7,format=gbrp"
    )


def ffread(path, w, h, vf, pre=()):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", *pre, "-i", str(path), "-filter_complex", vf, "-f", "rawvideo", "-pix_fmt", "bgr24", "-"],
        check=True, stdout=subprocess.PIPE,
    ).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)


# --- Çizim planı ---
class Still:
    """8K çizim: akşam renginde ışıklı/ışıksız iki hâli, pencere yanma zamanları ve mimari çizgileri."""

    def __init__(self, name, cx, bw, tint=(1, 1, 1)):
        self.cx, self.bw = cx, bw
        path = src / name
        self.lit = ffread(path, SW, SH, graded(SW, SH))[0]
        base = f"scale={SW}:{SH}:flags=area,format=gbrp,lut3d={tmp}/"
        self.unlit = ffread(path, SW, SH, base + "unlit.cube")[0]
        mask = ffread(path, SW, SH, base + "mask.cube")[0][..., 0]
        # gökyüzü açık çekilmiş çizim öteki planların koyuluğuna iner; pencere ışığı korunur
        keep = cv2.GaussianBlur(mask, (0, 0), 6)[..., None] / 255
        self.lit, self.unlit = ((im * (keep + (1 - keep) * np.array(tint))).astype(np.uint8) for im in (self.lit, self.unlit))
        on = cv2.morphologyEx((mask > 60).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
        count, labels = cv2.connectedComponents(on)
        _, cell = cv2.distanceTransformWithLabels(1 - on, cv2.DIST_L2, 3, labelType=cv2.DIST_LABEL_CCOMP)
        # her pencere kendi anında yanar (0-1); hücre haritası çeyrek boyda yeter
        times = np.random.default_rng(7).random(cell.max() + 1).astype(np.float32)
        self.when = times[cell[::4, ::4]]
        gray = cv2.GaussianBlur(cv2.cvtColor(ffread(path, SW, SH, f"scale={SW}:{SH}:flags=area")[0], cv2.COLOR_BGR2GRAY), (0, 0), 1.2)
        seg = cv2.createLineSegmentDetector(0).detect(gray)[0].reshape(-1, 4)
        size = np.hypot(seg[:, 0] - seg[:, 2], seg[:, 1] - seg[:, 3])
        mid = (seg[:, 0] + seg[:, 2]) / 2 / SW
        near = np.abs(mid - cx) < bw / 2 + 0.03  # bina: ince ayrıntı da çizilir; çevrede yalnız uzun çizgiler
        self.seg = seg[(size > 90) | (near & (size > 24))]
        y = 1 - np.maximum(self.seg[:, 1], self.seg[:, 3]) / SH
        self.start = np.clip(y - 0.05, 0, 1) * 1.05 + np.random.default_rng(3).random(len(y)) * 0.16
        self.long = np.hypot(self.seg[:, 0] - self.seg[:, 2], self.seg[:, 1] - self.seg[:, 3])
        self.tall = [self.extend(im) for im in (self.unlit, self.lit)]

    @staticmethod
    def extend(im):
        """Telefon: gökyüzü yukarı uzar ve koyulaşır, alt kısım sayfanın lacivertine erir."""
        out = np.empty((SKY + SH + FOOT, SW, 3), np.uint8)
        top = cv2.GaussianBlur(np.repeat(im[:8].mean(0, keepdims=True), 3, 0).astype(np.uint8), (0, 0), 450)[1]
        k = smooth(np.linspace(0, 1, SKY))[:, None, None] * 0.65 + 0.35
        out[:SKY] = (top[None] * k + np.array(NIGHT) * (1 - k)).astype(np.uint8)
        out[SKY : SKY + SH] = im
        a = np.linspace(0, 1, 40)[:, None, None]
        out[SKY : SKY + 40] = (out[SKY - 1] * (1 - a) + im[:40] * a).astype(np.uint8)
        k = smooth(np.linspace(0, 1, 420))[:, None, None]
        out[SKY + SH - 420 : SKY + SH] = (im[-420:] * (1 - k) + np.array(NIGHT) * k).astype(np.uint8)
        out[SKY + SH :] = NIGHT
        return out

    def view(self, tall, push):
        """Çizim koordinatından ekrana: (ölçek, x kayması, y kayması)."""
        if tall:
            w, h = TALL
            s = SAFE * w / (self.bw * SW) * (0.93 + 0.07 * push)
            return s, w / 2 - self.cx * SW * s, h * 0.40 - 0.44 * SH * s
        w, h = WIDE
        s = w / SW * (1.04 + 0.09 * push)
        return s, 0.0, -(SH * s - h) * 0.45

    def frame(self, tall, push, draw=9.0, reveal=1.0, lights=1.0, lines=0.0):
        w, h = TALL if tall else WIDE
        s, tx, ty = self.view(tall, push)
        off = SKY if tall else 0
        M = np.float32([[s, 0, tx], [0, s, ty - off * s]])
        warp = lambda im: cv2.warpAffine(im, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)  # noqa: E731
        lit, unlit = (self.tall[1], self.tall[0]) if tall else (self.lit, self.unlit)
        if lights >= 1:
            out = warp(lit)
        else:
            a = np.clip((lights * 1.15 - self.when) / 0.15, 0, 1)
            a = cv2.GaussianBlur(a, (0, 0), 3)
            q = np.float32([[s * 4, 0, tx], [0, s * 4, ty]])
            a = cv2.warpAffine(a, q, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            out = cv2.blendLinear(warp(lit), warp(unlit), a, 1 - a)
        if reveal < 1:  # aşağıdan yukarı dolar
            y = (np.arange(h, dtype=np.float32) - ty) / (SH * s)
            a = smooth((y - (1.0 - reveal * 1.35)) / 0.35).astype(np.float32)
            a = np.repeat(a[:, None], w, 1)
            paper = np.full_like(out, NIGHT)
            out = cv2.blendLinear(out, paper, a, 1 - a)
        if lines > 0:
            ink = np.zeros((h, w, 3), np.uint8)
            grow = smooth((draw - self.start) / 0.45)
            p = self.seg * s + [tx, ty, tx, ty]
            thick = 1 if tall else max(1, round(h / 720))
            for (x0, y0, x1, y1), k, size in zip(p, grow, self.long * s):
                if k * size > 5:  # nokta gibi görünen başlangıçlar çizilmez
                    end = (x0 + (x1 - x0) * k, y0 + (y1 - y0) * k)
                    cv2.line(ink, (int(x0 * 16), int(y0 * 16)), (int(end[0] * 16), int(end[1] * 16)), GOLD, thick, cv2.LINE_AA, 4)
            if not tall:  # solda proje adı duruyor: çizgiler orada kısılır
                k = 0.3 + 0.7 * smooth((np.linspace(0, 1, w) - 0.22) / 0.25)
                ink = cv2.multiply(ink, np.repeat((k * 255).astype(np.uint8)[None, :, None], h, 0).repeat(3, 2), scale=1 / 255)
            halo = cv2.resize(cv2.GaussianBlur(cv2.resize(ink, (w // 4, h // 4), interpolation=cv2.INTER_AREA), (0, 0), 4), (w, h))
            out = cv2.add(out, cv2.addWeighted(ink, lines, halo, lines * (0.45 if tall else 0.8), 0))
        return out


# --- Kat planı: her daire bir pencere ---
class Plan:
    """A2-A3 blok normal kat planı. Duvarlar çizgi, beş dairenin içi canlı sahne; kamera bir odadan çıkar, ötekine girer.

    Ölçü birimi planın kendi ızgarası: 1075 x 1525 (18,9 x 26,8 m). Masaüstünde plan ekranın üstünden ve altından taşar.
    """

    W, H, RES = 1075, 1525, 5 / 3
    FLATS = {  # duvar içinden geçen dikdörtgenler; oda sınırını planın kendi duvarı çizer
        "a": [(727, 0, 1075, 545), (745, 545, 1075, 762), (650, 370, 727, 430), (608, 430, 750, 545), (608, 688, 750, 762)],
        "b": [(0, 1112, 525, 1525), (525, 1155, 727, 1525)],
        "c": [(0, 0, 525, 412), (525, 0, 727, 365)],
        "d": [(0, 412, 370, 1112), (370, 720, 525, 803)],
        "e": [(727, 980, 1075, 1525), (745, 762, 1075, 980), (608, 762, 750, 838), (608, 980, 750, 1095), (650, 1095, 727, 1155)],
    }
    ROOMS = {"a": (864, 20, 1056, 320), "b": (18, 1246, 248, 1502)}  # girilen ve çıkılan salonlar

    def __init__(self):
        page = pymupdf.open(src / "A2-A3 BLOK NORMAL KATLAR.pdf")[0]
        k = 1200 / page.rect.height
        rows = [(a.x, a.y, b.x, b.y, d["width"] or 0) for d in page.get_drawings() for op, *pts in d["items"] if op == "l" for a, b in [pts[:2]]]
        q = np.array(rows)
        w, q = q[:, 4], (q[:, :4] * k - [149, 209, 149, 209]) * 1.8
        size = np.hypot(q[:, 0] - q[:, 2], q[:, 1] - q[:, 3])
        inside = (q.min(1) > 0) & (q[:, [0, 2]].max(1) < self.W) & (q[:, [1, 3]].max(1) < self.H)
        keep = inside & ~((w < 0.2) & (size > 80))  # pafta çerçevesi ve ölçü çizgileri dışarıda
        self.seg, self.wall = q[keep], w[keep] > 0.5
        ink = np.zeros((round(self.H * self.RES), round(self.W * self.RES)), np.uint8)
        for x0, y0, x1, y1 in (self.seg[self.wall] * self.RES).astype(int):
            cv2.line(ink, (int(x0), int(y0)), (int(x1), int(y1)), 255, 2)
        free = (ink == 0).astype(np.uint8)
        wide = cv2.distanceTransform(free, cv2.DIST_L2, 5) > 0.35 * self.RES * self.W / 18.9
        _, cell = cv2.connectedComponents(free, connectivity=4)
        free &= np.isin(cell, np.unique(cell[wide])).astype(np.uint8)  # duvarın çift çizgisinin arası oda değildir
        self.mask = {}
        for name, boxes in self.FLATS.items():
            m = np.zeros_like(ink)
            for x0, y0, x1, y1 in boxes:
                x0, y0, x1, y1 = (int(v * self.RES) for v in (max(x0, 14), max(y0, 14), min(x1, 1061), min(y1, 1511)))
                m[y0:y1, x0:x1] = free[y0:y1, x0:x1] * 255
            self.mask[name] = m

    @staticmethod
    def box(rects):
        r = np.array(rects, float).reshape(-1, 4)
        return np.array([*r[:, :2].min(0), *r[:, 2:].max(0)])

    def camera(self, tall, room, e, drift):
        """e=0 planın tamamı, e=1 salonun içi: plan ölçüsünden ekrana (ölçek, x, y)."""
        w, h = TALL if tall else WIDE
        cx, cy, bw = (0.5, 0.385, SAFE * 0.62) if tall else (0.755, 0.56 - 0.12 * drift, 0.44)
        s0 = bw * w / self.W * (1 + 0.05 * drift)
        t0 = np.array([cx * w - self.W / 2 * s0, cy * h - self.H / 2 * s0])
        x0, y0, x1, y1 = self.box(self.ROOMS[room])
        s1 = max(w / (x1 - x0), h / (y1 - y0)) * 1.02
        t1 = np.array([w / 2 - (x0 + x1) / 2 * s1, h / 2 - (y0 + y1) / 2 * s1])
        s = s0 ** (1 - e) * s1**e
        return s, *(t0 + (t1 - t0) * (s - s0) / (s1 - s0))

    def frame(self, tall, room, e, drift, scenes, on):
        """scenes: daire -> (görüntü, tam ekrandaki yeri); on: daire -> ışık (0-1)."""
        w, h = TALL if tall else WIDE
        s, tx, ty = self.camera(tall, room, e, drift)
        out = np.full((h, w, 3), NIGHT, np.uint8)
        for name, (im, full) in scenes.items():
            x0, y0, x1, y1 = self.box(self.FLATS[name[0]]) * s + [tx, ty, tx, ty]
            cx0, cy0, cx1, cy1 = max(0, int(x0)), max(0, int(y0)), min(w, int(x1) + 1), min(h, int(y1) + 1)
            if cx1 <= cx0 or cy1 <= cy0 or on[name] <= 0:
                continue
            ih, iw = im.shape[:2]
            z = max((x1 - x0) / iw, (y1 - y0) / ih)
            r = np.array([(x0 + x1) / 2 - iw * z / 2, (y0 + y1) / 2 - ih * z * 0.46, z])
            r[1] = np.clip(r[1], y1 - ih * z, y0)
            if name[0] == room:  # içine girilen dairenin sahnesi tam ekrandaki yerine oturur
                k = float(smooth(e))
                r = r * (1 - k) + np.array(full) * k
            z = r[2]
            if z < 0.6:
                im, z = cv2.resize(im, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA), z * 2
            size = (cx1 - cx0, cy1 - cy0)
            pic = cv2.warpAffine(im, np.float32([[z, 0, r[0] - cx0], [0, z, r[1] - cy0]]), size, flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            m, ms = self.mask[name[0]], s / self.RES
            if ms < 0.7:
                m, ms = cv2.resize(m, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA), ms * 2
            a = cv2.warpAffine(m, np.float32([[ms, 0, tx - cx0], [0, ms, ty - cy0]]), size, flags=cv2.INTER_LINEAR)
            a = a.astype(np.float32) * (on[name] / 255)
            part = out[cy0:cy1, cx0:cx1]
            part[:] = cv2.blendLinear(pic, part.copy(), a, 1 - a)
        ink = np.zeros_like(out)
        p = self.seg * s + [tx, ty, tx, ty]
        seen = (np.maximum(p[:, 0], p[:, 2]) > 0) & (np.minimum(p[:, 0], p[:, 2]) < w) & (np.maximum(p[:, 1], p[:, 3]) > 0) & (np.minimum(p[:, 1], p[:, 3]) < h)
        base = max(1, round(h / 1080 * (1.0 if s < 1.5 else 2.0)))
        for strong in (False, True):
            colour = GOLD if strong else tuple(int(c * 0.4) for c in GOLD)
            for x0, y0, x1, y1 in (p[seen & (self.wall == strong)] * 16).astype(int):
                cv2.line(ink, (int(x0), int(y0)), (int(x1), int(y1)), colour, base, cv2.LINE_AA, 4)
        return cv2.max(out, ink)


# --- Film planı: hız eğrisi + ileri hareketin yakınlaşma bulanıklığı ---
class Clip:
    def __init__(self, start, end, speed, crop):
        self.crop = crop
        w, h = WIDE
        self.frames = ffread(src / "YENİBOSNA 10645 PARSEL (1).mp4", w, h, f"[0:v]{graded(w, h)}", ("-ss", str(start), "-t", str(end - start)))
        pos, self.at, self.v = 0.0, [], []
        total = len(self.frames) - 1
        while pos <= total:
            v = float(np.interp(pos / total, np.linspace(0, 1, len(speed)), speed))
            self.at.append(pos)
            self.v.append(v)
            pos += v * 30 / FPS
        self.n = len(self.at)

    def pair(self, i):
        i = min(i, self.n - 1)
        f = self.frames[round(self.at[i])]
        w, h = WIDE
        k = max(0.0, self.v[i] - 1.15) * 0.022
        if k > 0.002:
            acc = np.zeros((h, w, 3), np.uint16)
            for j in range(8):
                z = 1 + k * j / 7 * 1.6
                acc += cv2.warpAffine(f, np.float32([[z, 0, w / 2 * (1 - z)], [0, z, h / 2 * (1 - z)]]), (w, h), flags=cv2.INTER_LINEAR)
            f = (acc // 8).astype(np.uint8)
        x = float(np.interp(i / max(1, self.n - 1), np.linspace(0, 1, len(self.crop)), self.crop))
        x = int(np.clip(x * w - TALL[0] / 2, 0, w - TALL[0]))
        return f, f[:, x : x + TALL[0]]


def writer(name, size, args):
    w, h = size
    return subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-",
         "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-an", "-c:v", "libx264", "-profile:v", "high",
         "-preset", "veryfast" if draft else "slow", *args, "-movflags", "+faststart",
         "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", str(OUT / name)],
        stdin=subprocess.PIPE,
    )


write_luts()
opening = Still("10645 render_6 - Photo.jpg", 0.475, 0.53, tint=(1, 0.94, 0.91))
closing = Still("10645 render_12 - Foto.jpg", 0.497, 0.73)


plan = Plan()
DRAW, SHEET = 4.5, 4.2  # sn: çizimden binaya; kat planında gezinti
courtyard = Clip(14.7, 18.6, (0.5, 0.5, 0.6, 1.5, 1.2, 0.9, 0.9, 0.9), (0.5, 0.5))
play = Clip(57.7, 59.6, (0.45, 0.45), (0.5, 0.5))
street = Clip(28.6, 31.3, (0.7, 0.7), (0.5, 0.5))
path = Clip(38.0, 40.0, (0.5, 0.5), (0.5, 0.5))
garden = Clip(45.6, 47.85, (1.0, 0.8, 0.8, 0.8, 1.1), (0.40, 0.42))
finale = Clip(56.3, 60.9, (2.4, 2.2, 1.5, 0.9, 0.7), (0.5, 0.5))


def story(i, n):
    """Çizim binaya döner; kamera geri çekilince bina bir dairenin içinde kalır, sonra başka bir daireden avluya girilir."""
    t = i / FPS
    u = t - DRAW
    push = float(smooth(t / (DRAW + 2)))
    if u >= SHEET:
        return courtyard.pair(i - int(DRAW * FPS))
    pair = []
    for tall in (False, True):
        if u < 1.7:
            view = opening.frame(tall, push, draw=t / 1.3 + 0.42, reveal=smooth((t - 1.4) / 1.5), lights=float(np.clip((t - 2.7) / 1.4, 0, 1)),
                                 lines=float(1 - smooth((t - 1.9) / 1.0)))
            held[tall] = view
        if u < 0:
            pair.append(view)
            continue
        out_, in_ = 1 - float(ease(u / 1.7)), float(ease((u - 2.6) / (SHEET - 2.6)))
        room, e = ("a", out_) if u < 2.2 else ("b", in_)
        k = max(0, i - int(DRAW * FPS))
        w, h = TALL if tall else WIDE
        wide = lambda clip: (clip.pair(k)[0], (w / 2 - WIDE[0] / 2, 0, 1.0))  # noqa: E731
        scenes = {"a": (held[tall], (0, 0, 1.0)), "b": wide(courtyard), "c": wide(play), "d": wide(path), "e": wide(street)}
        on = {"a": 1.0, **{name: float(smooth((u - at) / 0.45)) for name, at in (("e", 0.75), ("d", 0.95), ("c", 1.15), ("b", 1.35))}}
        if tall:  # uzatılmış dikey görüntünün lacivert altı dairede boş oda bırakır: yerini yatay görüntü alır
            (s, x, y), (sw, _, yw) = opening.view(True, push), opening.view(False, push)
            scenes["a+"], on["a+"] = (held[False], (x, y - yw * s / sw, s / sw)), 1 - float(smooth(out_ / 0.6))
        pair.append(plan.frame(tall, room, e, u / SHEET, scenes, on))
    return tuple(pair)


held = {}


def ease(x):
    x = float(np.clip(x, 0, 1))
    return x**3 * (x * (6 * x - 15) + 10)


def close_shot(i, n):
    t = i / n
    return finale.pair(i)[0], closing.frame(True, 1 - t, lights=float(np.clip(0.45 + t * 1.3, 0, 1)))


def fins(old, new, t):
    """Geçiş: cephenin dikey kolonları gibi sırayla açılan dilimler, önünde ince altın kenar."""
    h, w = new.shape[:2]
    count = 4 if h > w else 6
    out = old.copy()
    for k in range(count):
        x0, x1 = w * k // count, w * (k + 1) // count
        p = ease((t * 1.45 - 0.45 * k / (count - 1)))
        cut = round((x1 - x0) * p)
        if cut <= 0:
            continue
        lag = round((1 - p) * w * 0.05)  # içerideki görüntü hafif geriden gelir
        out[:, x0 : x0 + cut] = np.roll(new, -lag, 1)[:, x0 : x0 + cut] if x0 + cut + lag < w else new[:, x0 : x0 + cut]
        if cut < x1 - x0:
            out[:, x0 + cut : x0 + cut + max(1, w // 960)] = GOLD
    return out


shots = [(DRAW * FPS + courtyard.n, story), (garden.n, lambda i, n: garden.pair(i)), (finale.n, close_shot)]

outs = [writer("bahcelievler-vitrin.mp4", WIDE, ["-crf", "26", "-maxrate", "3400k", "-bufsize", "6800k"]),
        writer("bahcelievler-vitrin-mobil.mp4", TALL, ["-crf", "25", "-maxrate", "1300k", "-bufsize", "2600k"])]
count, tail = 0, []
for k, (n, shot) in enumerate(shots):
    n = int(n)
    last = k == len(shots) - 1
    fresh = []
    for i in range(n):
        pair = shot(i, n)
        if i < len(tail):
            pair = tuple(fins(old, new, (i + 1) / (len(tail) + 1)) for new, old in zip(pair, tail[i]))
        if not last and i >= n - FADE:
            fresh.append(pair)
            continue
        for out, frame in zip(outs, pair):
            out.stdin.write(np.ascontiguousarray(frame).tobytes())
        count += 1
    tail = fresh
for out in outs:
    out.stdin.close()
    if out.wait():
        sys.exit(1)
print(f"{count / FPS:.2f} sn")
