#!/usr/bin/env python3
"""Ana sayfa vitrini için Bahçelievler filmi (sessiz, yazısız): masaüstü 16:9 ve telefon 9:16.

Akış: gerçek kat planı altın çizgiyle çizilir, kamera eğilirken katlar üst üste yükselir ve bina çizimine oturur;
çizim gerçek görünüme döner, pencereler yanar. Kamera avluya, bahçeye ve cepheye girer, binanın bütünüyle kapanır.
Bütün planlar aynı aydınlık akşam rengine çekilir.

Gerekenler: ffmpeg, `pip install numpy scipy opencv-python-headless pymupdf`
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
from scipy.spatial.transform import Rotation, Slerp

FPS = 24
NIGHT = (46, 15, 10)  # --navy-950 (BGR)
GOLD = (124, 181, 214)  # --gold-400 (BGR)
SW, SH = 2400, 1350  # çizimlerin çalışma boyutu
SKY, FOOT = 1000, 1700  # telefonda gökyüzünün ve lacivert zeminin uzatma payı
SAFE = 484 / 608  # 390x844 telefonda 9:16 karenin görünen genişliği (kenar payı düşülmüş)
FADE = 7  # planlar arası geçiş (kare)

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


# --- Kat planından binaya: PDF'teki gerçek plan çizgileri, 3B ---
class Plan:
    """A2-A3 blok normal kat planı. Bitiş kamerası açılış çizimindeki bloğa oturacak şekilde çözüldü (en küçük kareler)."""

    WIDTH, DEPTH, FLOORS = 18.9, 26.8, 8
    STOREY = 24.4 * 0.953 / FLOORS
    END = Rotation.from_rotvec([1.52420178, 0.513434424, -0.49832017])
    END_T, FOCAL = np.array([-11.5272459, 10.7447783, 34.3304135]), 772.24  # 1920x1080 çizim ölçüsü

    def __init__(self):
        page = pymupdf.open(src / "A2-A3 BLOK NORMAL KATLAR.pdf")[0]
        k = 1200 / page.rect.height
        rows = [(a.x, a.y, b.x, b.y, d["width"] or 0) for d in page.get_drawings() for op, *pts in d["items"] if op == "l" for a, b in [pts[:2]]]
        q = np.array(rows)
        w = q[:, 4]
        q = q[:, :4] * k
        size = np.hypot(q[:, 0] - q[:, 2], q[:, 1] - q[:, 3])
        x0, y0, x1, y1 = 151, 211, 744, 1054  # planın sayfadaki yeri; pafta çerçevesi ve sokak adı dışarıda kalır
        inside = (q[:, [0, 2]].min(1) > x0) & (q[:, [0, 2]].max(1) < x1) & (q[:, [1, 3]].min(1) > y0) & (q[:, [1, 3]].max(1) < y1)
        keep = inside & (size > 8) & ~((w < 0.2) & (size > 45))  # ölçü çizgileri çizilmez
        q, w = q[keep], w[keep]
        m = lambda x, y: np.stack([(x - x0) / (x1 - x0) * self.WIDTH, (y1 - y) / (y1 - y0) * self.DEPTH], 1)  # noqa: E731
        self.a, self.b = m(q[:, 0], q[:, 1]), m(q[:, 2], q[:, 3])
        self.wall = w > 0.5
        edge = lambda p: (p[:, 0] < 0.35) | (p[:, 0] > self.WIDTH - 0.35) | (p[:, 1] < 0.35) | (p[:, 1] > self.DEPTH - 0.35)  # noqa: E731
        self.shell = edge(self.a) & edge(self.b) & self.wall
        mid = (self.a + self.b) / 2 / [self.WIDTH, self.DEPTH]
        far = np.abs(mid - 0.5).max(1) * 2  # dış duvardan içeri doğru çizilir
        self.start = (1 - far) * 0.55 + np.random.default_rng(5).random(len(mid)) * 0.2
        # kuşbakışı başlangıç: plan ekrana paralel, bitişe en az dönüşle ulaşan dik açı
        flat = min((Rotation.from_matrix(np.array([[c, s_, 0], [s_, -c, 0], [0, 0, -1]], float)) for c, s_ in ((1, 0), (0, 1), (-1, 0), (0, -1))),
                   key=lambda rot: (self.END * rot.inv()).magnitude())
        self.turn = Slerp([0, 1], Rotation.concatenate([flat, self.END]))
        axis = self.END.inv().apply([0, 0, 1])
        eye = -self.END.inv().apply(self.END_T)
        self.far_end = 40.0
        self.look = np.array([self.WIDTH / 2, self.DEPTH / 2, 0]), eye + axis * self.far_end

    def draw(self, tall, view, t):
        """t: saniye. 0-1,6 plan çizilir; 1,9-3,9 kamera eğilir, katlar yükselir."""
        w, h = TALL if tall else WIDE
        e = float(smooth((t - 1.9) / 2.0))
        rot = self.turn([e])[0]
        target = self.look[0] * (1 - e) + self.look[1] * e
        dist = 46 * (1 - e) + self.far_end * e

        def raw(p):
            c = rot.apply(p - target) + [0, 0, dist]
            return c[:, :2] / np.maximum(c[:, 2:], 1) * self.FOCAL + [960, 540]

        # başlangıçta plan ekranda ayrılan kutuya oturur, sonda çizimin kendi yerine
        s, tx, ty = view
        s *= SW / 1920
        flat = self.turn([0])[0].apply(np.array([[0, 0, 0], [self.WIDTH, self.DEPTH, 0]]) - self.look[0])[:, :2] * self.FOCAL / 46
        span = np.abs(flat[1] - flat[0])
        box = (0.5, 0.385, SAFE * 0.94, 0.36) if tall else (0.70, 0.49, 0.50, 0.72)
        fit = min(box[2] * w / span[0], box[3] * h / span[1]) * (1 + 0.04 * min(t / 1.9, 1))
        scale = fit * (1 - e) + s * e
        shift = np.array([box[0] * w - 960 * fit, box[1] * h - 540 * fit]) * (1 - e) + np.array([tx, ty]) * e
        project = lambda p: raw(p) * scale + shift  # noqa: E731

        ink = np.zeros((h, w, 3), np.uint8)
        thick = 1 if tall else max(1, round(h / 720))

        def strokes(p, q, light, width=1):
            colour = tuple(int(c * light) for c in GOLD)
            for u, v in zip((p * 16).astype(int), (q * 16).astype(int)):
                cv2.line(ink, tuple(map(int, u)), tuple(map(int, v)), colour, width, cv2.LINE_AA, 4)

        lift = lambda p, z: np.column_stack([p, np.full(len(p), z)])  # noqa: E731
        grow = smooth((t / 1.35 + 0.25 - self.start) / 0.45)[:, None]
        for floor in range(self.FLOORS):
            up = float(smooth((t - 2.1 - 0.17 * floor) / 0.5))
            if floor and up <= 0:
                break
            z0 = floor * self.STOREY
            z1 = z0 + self.STOREY * up
            inner = (1 - 0.8 * e) * (1 if floor == 0 else 0.45)
            some = ~self.shell & (self.wall | (floor == 0))
            base = z0 if floor == 0 else z1 - self.STOREY * 0.02
            for group, light in ((some & ~self.wall, inner * 0.45), (some & self.wall, inner), (self.shell, 1.0)):
                a, b, g = self.a[group], self.b[group], grow[group]
                seen = g[:, 0] > 0.02
                a, b = a[seen], a[seen] + (b[seen] - a[seen]) * g[seen]
                if not len(a):
                    continue
                if light > 0.06:
                    strokes(project(lift(a, base)), project(lift(b, base)), light, thick)
                if up > 0 and light > 0.06 and group is self.shell:
                    strokes(project(lift(a, z1)), project(lift(b, z1)), light, thick)
                    strokes(project(lift(a, z0)), project(lift(a, z1)), light * 0.5, 1)
                elif up > 0 and floor == 0 and light > 0.06:
                    strokes(project(lift(a, z1)), project(lift(b, z1)), light * 0.6, 1)
        if not tall:  # proje adının altına denk gelen çizgiler kısılır
            left = int(w * 0.6)
            k = 0.22 + 0.78 * smooth((np.linspace(0, 0.6, left) - 0.40) / 0.17)
            ink[:, :left] = (ink[:, :left] * k[None, :, None]).astype(np.uint8)
        halo = cv2.resize(cv2.GaussianBlur(cv2.resize(ink, (w // 4, h // 4), interpolation=cv2.INTER_AREA), (0, 0), 4), (w, h))
        return cv2.add(np.full_like(ink, NIGHT), cv2.addWeighted(ink, 1, halo, 0.45 if tall else 0.8, 0))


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
RISE = 3.75  # kat planından yükselen bina bu saniyede açılış çizimine dönüşür


def open_shot(i, n):
    t = i / FPS
    u = t - RISE
    kw = dict(reveal=smooth((u - 0.35) / 1.3), lights=float(np.clip((u - 1.3) / 1.2, 0, 1)), lines=float(1 - smooth((u - 0.8) / 0.9)))
    push = smooth(max(u, 0) / (n / FPS - RISE))
    pair = []
    for tall in (False, True):
        mix = float(smooth(u / 0.5))
        frame = opening.frame(tall, push, **kw) if mix > 0 else None
        if mix < 1:
            lines = plan.draw(tall, opening.view(tall, push), t)
            frame = lines if frame is None else cv2.addWeighted(frame, mix, lines, 1 - mix, 0)
        pair.append(frame)
    return tuple(pair)


orbit = Clip(27.9, 31.3, (2.4, 1.1, 0.8, 0.8, 0.8), (0.5, 0.45))


def close_shot(i, n):
    t = i / n
    return orbit.pair(i)[0], closing.frame(True, 1 - t, lights=float(np.clip(0.45 + t * 1.3, 0, 1)))


courtyard = Clip(15.4, 18.6, (2.6, 1.0, 0.8, 0.8, 1.0, 2.6), (0.5, 0.5))
garden = Clip(45.6, 47.85, (2.2, 0.8, 0.8, 0.8, 1.8), (0.40, 0.42))
facade = Clip(23.9, 25.9, (2.2, 0.8, 0.8, 0.8, 2.2), (0.42, 0.62))
shots = [(6.6 * FPS, open_shot), (courtyard.n, lambda i, n: courtyard.pair(i)), (garden.n, lambda i, n: garden.pair(i)),
         (facade.n, lambda i, n: facade.pair(i)), (orbit.n, close_shot)]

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
            a = (i + 1) / (len(tail) + 1)
            pair = tuple(cv2.addWeighted(new, a, old, 1 - a, 0) for new, old in zip(pair, tail[i]))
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
