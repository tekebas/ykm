#!/usr/bin/env python3
"""Proje ve dekor görsellerini lacivert temayla uyumlu hale getirir (renk dengesi, kontrast, netlik).

    python3 scripts/grade_images.py            # işler, rapor yazar
    python3 scripts/grade_images.py --report   # yalnız ölçer, dosyalara dokunmaz

Her görsel bir kez işlenir: işlenenlerin özeti scripts/image-report.json içinde tutulur, aynı dosya
ikinci kez derecelendirilmez. Yeni görsel eklenince betiği yeniden çalıştırmak yeterlidir.
Kat planları (adında "-plan-" geçenler) çizim olduğu için renk işleminden muaftır.
Canlıya almak için: `manage.py import_portfolio` (dosya özeti değişen görselleri yeniden yükler).
"""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
DIRS = [ROOT / "backend/apps/pages/content/portfolio_images", ROOT / "backend/apps/pages/content/decor_images"]
REPORT = ROOT / "scripts/image-report.json"
MIN_WIDTH = 1600  # altı: tam ekran kapakta bulanık görünür


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()[:16]


def measure(a: np.ndarray) -> dict:
    lum = a @ np.array([0.2126, 0.7152, 0.0722])
    lo, hi = np.percentile(lum, [1, 99])
    means = a.reshape(-1, 3).mean(0)
    return {
        "parlaklik": round(float(lum.mean()), 1),
        "kontrast_araligi": round(float(hi - lo), 1),
        "renk_sapmasi_rb": round(float(means[0] - means[2]), 1),
    }


def grade(img: Image.Image) -> tuple[Image.Image, list[str]]:
    a = np.asarray(img, dtype=np.float32)
    notes = []

    # 1) Renk dengesi: nötre doğru kısmi düzeltme (en çok %35; gün batımı gibi bilinçli tonları bozmaz)
    means = a.reshape(-1, 3).mean(0)
    gains = 1 + (means.mean() / means - 1) * 0.35
    gains = np.clip(gains, 0.94, 1.06)
    if np.abs(gains - 1).max() > 0.012:
        a = a * gains
        notes.append("renk dengesi")

    # 2) Kontrast: uçları kırpmadan siyah/beyaz noktası
    lum = a @ np.array([0.2126, 0.7152, 0.0722])
    lo, hi = np.percentile(lum, [0.4, 99.6])
    if hi - lo < 232:
        lo2, hi2 = lo * 0.6, hi + (255 - hi) * 0.6
        a = (a - lo2) * (255.0 / max(hi2 - lo2, 1))
        notes.append("kontrast")

    # 3) Pozlama: karanlık ya da soluk kareyi orta tonlardan düzelt
    a = np.clip(a, 0, 255)
    mean = float((a @ np.array([0.2126, 0.7152, 0.0722])).mean())
    if mean < 105:
        g = max(0.82, np.log(118 / 255) / np.log(max(mean, 1) / 255))
        a = 255 * (a / 255) ** g
        notes.append("gölgeler açıldı")
    elif mean > 178:
        a = 255 * (a / 255) ** 1.08
        notes.append("parlaklık dengelendi")

    # 4) Lacivert uyumu: gölgelere çok hafif soğuk ton, ışıklara hafif sıcaklık (bölünmüş tonlama)
    lum = (a @ np.array([0.2126, 0.7152, 0.0722]) / 255)[..., None]
    shadow = np.array([-2.5, -0.5, 4.5]) * (1 - lum) ** 2
    light = np.array([1.5, 0.6, -1.5]) * lum**2
    a = a + shadow + light

    out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    out = out.filter(ImageFilter.UnsharpMask(radius=1.4, percent=45, threshold=3))
    notes.append("lacivert tonlama + netlik")
    return out, notes


def main() -> int:
    only_report = "--report" in sys.argv
    state = json.loads(REPORT.read_text()) if REPORT.exists() else {"images": {}}
    done = state["images"]
    for d in DIRS:
        for p in sorted(d.iterdir()):
            if p.suffix.lower() not in {".webp", ".jpg", ".jpeg", ".png"}:
                continue
            key = str(p.relative_to(ROOT))
            img = Image.open(p).convert("RGB")
            entry = done.get(key, {})
            flags = []
            if img.width < MIN_WIDTH and img.height < MIN_WIDTH:
                flags.append(f"düşük çözünürlük ({img.width}x{img.height}): daha büyük özgün dosya istenmeli")
            if entry.get("sha") == sha(p):
                entry["uyari"] = flags
                continue
            before = measure(np.asarray(img, dtype=np.float32))
            entry = {"boyut": f"{img.width}x{img.height}", "once": before, "uyari": flags}
            if "-plan-" in p.name:
                entry["islem"] = ["kat planı: renk işlemi uygulanmaz"]
            elif not only_report:
                out, notes = grade(img)
                if p.suffix.lower() == ".webp":
                    out.save(p, "WEBP", quality=90, method=6)
                else:
                    out.save(p, quality=92, subsampling=0)
                entry["islem"] = notes
                entry["sonra"] = measure(np.asarray(out, dtype=np.float32))
            if not only_report:
                entry["sha"] = sha(p)
            done[key] = entry
    if not only_report:
        REPORT.write_text(json.dumps(state, ensure_ascii=False, indent=1) + "\n")
    flagged = {k: v["uyari"] for k, v in done.items() if v.get("uyari")}
    print(f"{len(done)} görsel. Uyarı: {len(flagged)}")
    for k, v in flagged.items():
        print(" -", k, "|", "; ".join(v))
    return 0


if __name__ == "__main__":
    sys.exit(main())
