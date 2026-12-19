"""K KANCA logosunu yeniden üretir: tek, geometrik K monogramı + KANCA yazısı (altında İNŞAAT).

    python3 frontend/scripts/build_logo.py     # public/brand/*.svg ve src/app/icon.svg yazılır

Kural (CLAUDE.md): monogramda kanca/vinç sembolü YOK. K = dikey gövde + iki kol; alt kol altın.
Renkler globals.css'teki token'larla aynı tutulur. PNG'ler için: scripts/render_logo_png.mjs
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORD = json.loads((Path(__file__).with_name("logo-wordmark.json")).read_text(encoding="utf8"))

NAVY = "#0a0f2e"
FG = "#f2f5fa"
GOLD = "#d6b57c"
GOLD_ON_LIGHT = "#8a6a34"


def mark(fg, gold, stem=14):
    """100x100 kutuda K: gövde, üst kol (fg) ve alt kol (altın)."""
    x0 = 14
    x1 = x0 + stem
    g = x1 + 6  # gövde ile kollar arasındaki boşluk
    w = stem + 4
    return (
        f'<rect x="{x0}" y="0" width="{stem}" height="100" fill="{fg}"/>'
        f'<path d="M{g} 50L{g + 38} 0H{g + 38 + w}L{g + w} 50Z" fill="{fg}"/>'
        f'<path d="M{g} 50H{g + w}L{g + 38 + w} 100H{g + 38}Z" fill="{gold}"/>'
    )


# Yazı ölçekleri: KANCA monogramın yüksekliğine yakın, İNŞAAT küçük ekranda (50 px logo) okunur boyda
KANCA_SCALE = 1.5
INSAAT_SCALE = 2.2
WORD_X = 118
VIEW = "4 -6 506 116"
INSAAT_BASELINE = 100  # monogramın alt kenarıyla aynı çizgi
# KANCA'daki K harfinin dikey gövdesinin sol kenarı (çizgi verisinde). İ buraya hizalanır: K'nin ince
# tırnağına (serif) hizalanınca İ sola taşmış gibi duruyordu.
K_STEM_X = 7.424

# İNŞAAT harfleri (çizgi verisindeki alt yollar): İ = gövde + nokta, Ş = gövde + çengel, A = bacaklar + çizgi
INSAAT_LETTERS = [(0, 1), (2,), (3, 4), (5, 6), (7, 8), (9,)]
_NUM = re.compile(r"-?\d*\.?\d+(?:e-?\d+)?")


def _x_range(d):
    """Mutlak komutlu (M L H V C Q Z) yol verisinin yatay sınırları."""
    xs = []
    for cmd, args in re.findall(r"([MLHVCQZ])([^MLHVCQZ]*)", d):
        n = [float(t) for t in _NUM.findall(args)]
        if cmd == "H":
            xs += n
        elif cmd != "V":
            xs += n[0::2]
    return min(xs), max(xs)


def word(fg, gold):
    """KANCA ve altında İNŞAAT. İNŞAAT'ın ilk harfi K'nin gövdesine, son harfi A'nın sağ kenarına
    oturur; aradaki harfler eşit aralıkla dağılır. Böylece iki satır tek blok gibi durur."""
    k, i = WORD["kanca"], WORD["insaat"]
    _, k_max = _x_range(k["d"])
    left = WORD_X + K_STEM_X * KANCA_SCALE
    right = WORD_X + k_max * KANCA_SCALE
    subs = re.findall(r"M[^M]*", i["d"])
    letters = ["".join(subs[j] for j in idx) for idx in INSAAT_LETTERS]
    spans = [_x_range(d) for d in letters]
    widths = [(b - a) * INSAAT_SCALE for a, b in spans]
    gap = (right - left - sum(widths)) / (len(letters) - 1)
    out = f'<path transform="translate({WORD_X} 62) scale({KANCA_SCALE})" fill="{fg}" d="{k["d"]}"/>'
    x = left
    for d, (a, _), w in zip(letters, spans, widths):
        tx = round(x - a * INSAAT_SCALE, 2)
        out += f'<path transform="translate({tx} {INSAAT_BASELINE}) scale({INSAAT_SCALE})" fill="{gold}" d="{d}"/>'
        x += w + gap
    return out


def svg(view, body):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" role="img" aria-label="Kanca İnşaat">'
        f"<title>Kanca İnşaat</title>{body}</svg>\n"
    )


def main():
    brand = ROOT / "public" / "brand"
    out = {
        brand / "logo-on-dark.svg": svg(VIEW, mark(FG, GOLD) + word(FG, GOLD)),
        brand / "logo-on-light.svg": svg(VIEW, mark(NAVY, GOLD_ON_LIGHT) + word(NAVY, GOLD_ON_LIGHT)),
        brand / "mark-on-dark.svg": svg("0 0 100 100", mark(FG, GOLD)),
        brand / "mark-on-light.svg": svg("0 0 100 100", mark(NAVY, GOLD_ON_LIGHT)),
        # Sekme simgesi: lacivert kare içinde kalın K (16 px'te okunur)
        ROOT / "src" / "app" / "icon.svg": svg(
            "0 0 100 100",
            f'<rect width="100" height="100" fill="{NAVY}"/><g transform="translate(17 18) scale(0.64)">{mark(FG, GOLD, stem=18)}</g>',
        ),
    }
    for path, text in out.items():
        path.write_text(text, encoding="utf8")
        print(path.relative_to(ROOT))


if __name__ == "__main__":
    main()
