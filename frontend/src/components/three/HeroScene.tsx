"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Group,
  LineBasicMaterial,
  ShaderMaterial,
  Vector3,
} from "three";

/**
 * "Dönüşüm" sahnesi: kentsel dönüşüm sürecini döngü hâlinde anlatan tel kafes çizim.
 *   01 Riskli yapı tespiti: eğri, çatlaklı eski apartmanı tarama çizgisi baştan sona geçer.
 *   02 Kontrollü yıkım: katlar yukarıdan aşağı sökülür.
 *   03 İnşa: kule vinç her katı taşıyıp yerine bırakır.
 *   04 Yeni yaşam: vinç çekilir, pencereler yanar; arkada İstanbul silueti.
 * Sitenin çizim dili korunur: dolgu, ışık, gölge yok; yalnız çizgi + birkaç sıcak pencere.
 * Maliyet: ~12 draw call, tüm geometri bir kez kurulur; animasyon uniform ve dönüşümlerle yapılır
 * (kare başına tampon güncellemesi yok). dpr ≤ 1.5, görünmezken frameloop="never".
 */

// ---------------------------------------------------------------- renk ve ölçüler
const GILT = "#c9a878";
const ASH = "#8f8678";
const RUST = "#d4825e";
const STONE = "#b9ae9c";
const WARM = "#f0cf94";

const OLD_FLOORS = 5;
const OLD_FH = 0.34;
const OLD_W = 1.5;
const OLD_D = 1.1;

const NEW_FLOORS = 8;
const NEW_FH = 0.3;
const NEW_W = 1.72;
const NEW_D = 1.3;
const NEW_BAYS = 5;

const CRANE_X = 1.75;
const CRANE_Z = -0.75;
const MAST_H = 3.35;
const JIB_L = 2.3;
/** Jib'in bina merkezine baktığı açı (yerel -x ekseni binaya döner). */
const AIM = Math.atan2(-CRANE_Z, CRANE_X);
const REACH = Math.hypot(CRANE_X, CRANE_Z);
const PICKUP = AIM + 0.75;

// ---------------------------------------------------------------- zaman çizelgesi (sn)
const T_OLD = 3.4;
const T_DEMO = 3.2;
const T_PREP = 1.1;
const FLOOR_T = 1.35;
const T_BUILD = NEW_FLOORS * FLOOR_T;
const T_FINISH = 1.6;
const T_HOLD = 3.6;
const T_RESET = 1.4;
const LOOP = T_OLD + T_DEMO + T_PREP + T_BUILD + T_FINISH + T_HOLD + T_RESET;

export const PHASES = ["Riskli yapı tespiti", "Kontrollü yıkım", "Kat kat inşa", "Yeni, güvenli yapı"] as const;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};
const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

// ---------------------------------------------------------------- geometri yardımcıları
/** Kat bilgili çizgi geometrisi kurucusu: her köşe `aFloor` taşır, gölgelendirici katı ona göre gösterir. */
class Lines {
  pos: number[] = [];
  floor: number[] = [];
  rand: number[] = [];
  private warp?: (p: [number, number, number]) => [number, number, number];

  constructor(warp?: (p: [number, number, number]) => [number, number, number]) {
    this.warp = warp;
  }

  seg(a: [number, number, number], b: [number, number, number], f = 0) {
    const pa = this.warp ? this.warp(a) : a;
    const pb = this.warp ? this.warp(b) : b;
    this.pos.push(...pa, ...pb);
    this.floor.push(f, f);
    this.rand.push(0, 0);
  }

  poly(pts: [number, number, number][], f = 0, closed = false) {
    for (let i = 0; i < pts.length - 1; i++) this.seg(pts[i], pts[i + 1], f);
    if (closed && pts.length > 2) this.seg(pts[pts.length - 1], pts[0], f);
  }

  /** Yatay dikdörtgen (y kotunda). */
  ring(cx: number, y: number, cz: number, w: number, d: number, f = 0) {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    this.poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], f, true);
  }

  /** Kutu kenarları (alt yüz y0). */
  box(cx: number, y0: number, cz: number, w: number, h: number, d: number, f = 0) {
    this.ring(cx, y0, cz, w, d, f);
    this.ring(cx, y0 + h, cz, w, d, f);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.seg([cx + (sx * w) / 2, y0, cz + (sz * d) / 2], [cx + (sx * w) / 2, y0 + h, cz + (sz * d) / 2], f);
  }

  /** Ön cephede (z sabit) pencere dikdörtgeni. */
  winZ(x: number, y: number, z: number, w: number, h: number, f = 0) {
    this.poly([[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], f, true);
  }

  /** Yan cephede (x sabit) pencere dikdörtgeni. */
  winX(x: number, y: number, z: number, d: number, h: number, f = 0) {
    this.poly([[x, y, z], [x, y, z + d], [x, y + h, z + d], [x, y + h, z]], f, true);
  }

  build() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.pos, 3));
    g.setAttribute("aFloor", new Float32BufferAttribute(this.floor, 1));
    g.setAttribute("aRand", new Float32BufferAttribute(this.rand, 1));
    return g;
  }
}

/** Deterministik gürültü (her yüklemede aynı çizim). */
const hash = (a: number, b = 0, c = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Kat gölgelendiricisi: `uBuild` "kaç kat görünür" değeridir (kesirli). Kat f'nin görünürlüğü
 * clamp(uBuild − f); görünmeyen kat `uDrop` kadar kayar (inşada yukarıdan iner, yıkımda aşağı düşer).
 * Pencere ışıkları `uLights` ile `aRand` sırasına göre yanar.
 */
function floorMaterial(color: string, { additive = false, opacity = 1 } = {}) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? AdditiveBlending : undefined,
    uniforms: {
      uBuild: { value: 0 },
      uDrop: { value: 0.18 },
      uOpacity: { value: opacity },
      uLights: { value: 1 },
      uColor: { value: new Color(color) },
    },
    vertexShader: /* glsl */ `
      attribute float aFloor;
      attribute float aRand;
      uniform float uBuild;
      uniform float uDrop;
      varying float vA;
      varying float vR;
      void main() {
        float a = clamp(uBuild - aFloor, 0.0, 1.0);
        vec3 p = position;
        p.y += (1.0 - a) * (1.0 - a) * uDrop;
        vA = a;
        vR = aRand;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uLights;
      varying float vA;
      varying float vR;
      void main() {
        float a = vA * vA * (3.0 - 2.0 * vA) * uOpacity * smoothstep(vR, vR + 0.06, uLights);
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
}

// ---------------------------------------------------------------- eski bina (riskli yapı)
function oldBuilding() {
  // Hafif eğiklik + köşe bazlı titreşim: ortak köşeler aynı kalır, çizim "yorgun" görünür
  const warp = ([x, y, z]: [number, number, number]): [number, number, number] => [
    x + y * 0.035 + (hash(x, y, z) - 0.5) * 0.022,
    y + (hash(z, x, y) - 0.5) * 0.012,
    z + (hash(y, z, x) - 0.5) * 0.022,
  ];
  const L = new Lines(warp);
  const C = new Lines(warp);
  const zF = OLD_D / 2;
  const xR = OLD_W / 2;
  for (let f = 0; f < OLD_FLOORS; f++) {
    const y = f * OLD_FH;
    L.box(0, y, 0, OLD_W, OLD_FH, OLD_D, f);
    // ön cephe: 4 pencere, orta iki aks balkonlu
    for (let i = 0; i < 4; i++) {
      const wx = -xR + 0.1 + i * 0.35;
      L.winZ(wx, y + 0.1, zF, 0.2, 0.17, f);
      if (f > 0 && (i === 1 || i === 2)) {
        L.poly([[wx - 0.04, y + 0.02, zF], [wx - 0.04, y + 0.02, zF + 0.13], [wx + 0.24, y + 0.02, zF + 0.13], [wx + 0.24, y + 0.02, zF]], f);
        L.seg([wx - 0.04, y + 0.1, zF + 0.13], [wx + 0.24, y + 0.1, zF + 0.13], f);
      }
    }
    // yan cephe: 3 pencere
    for (let i = 0; i < 3; i++) L.winX(xR, y + 0.1, -zF + 0.14 + i * 0.32, 0.18, 0.17, f);
  }
  // kırma çatı (en üst katla birlikte sökülür)
  const top = OLD_FLOORS * OLD_FH;
  const r = 0.28;
  const ridge: [number, number, number][] = [[-0.35, top + r, 0], [0.35, top + r, 0]];
  L.seg(ridge[0], ridge[1], OLD_FLOORS - 1);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) L.seg([(sx * OLD_W) / 2, top, (sz * OLD_D) / 2], sx < 0 ? ridge[0] : ridge[1], OLD_FLOORS - 1);
  // baca
  L.box(0.42, top + 0.05, -0.2, 0.09, 0.3, 0.09, OLD_FLOORS - 1);

  // çatlaklar: ön ve yan cephede kırık çizgiler
  const crack = (pts: [number, number][], face: "z" | "x") => {
    for (let i = 0; i < pts.length - 1; i++) {
      const f = Math.min(OLD_FLOORS - 1, Math.floor(pts[i][1] / OLD_FH));
      const p = (q: [number, number]): [number, number, number] => (face === "z" ? [q[0], q[1], zF + 0.003] : [xR + 0.003, q[1], q[0]]);
      C.seg(p(pts[i]), p(pts[i + 1]), f);
    }
  };
  crack([[-0.62, 0.02], [-0.55, 0.16], [-0.6, 0.27], [-0.48, 0.4], [-0.53, 0.55], [-0.42, 0.66]], "z");
  crack([[0.18, 0.69], [0.24, 0.8], [0.19, 0.93], [0.3, 1.04], [0.26, 1.18]], "z");
  crack([[0.66, 1.37], [0.58, 1.46], [0.63, 1.58], [0.52, 1.66]], "z");
  crack([[-0.3, 0.05], [-0.22, 0.2], [-0.28, 0.33], [-0.16, 0.45], [-0.2, 0.6]], "x");
  return { lines: L.build(), cracks: C.build() };
}

// ---------------------------------------------------------------- yeni bina
function newBuilding() {
  const L = new Lines();
  const zF = NEW_D / 2;
  const bayW = NEW_W / NEW_BAYS;
  for (let f = 0; f < NEW_FLOORS; f++) {
    const y = f * NEW_FH;
    const setback = f >= NEW_FLOORS - 2; // son iki kat geri çekilmiş teras katı
    const w = setback ? NEW_W - bayW * 2 : NEW_W;
    const cx = setback ? -bayW : 0;
    const xR = cx + w / 2;
    const xL = cx - w / 2;
    // döşeme kenarı (hafif taşkın) ve tavan
    L.ring(cx, y, 0, w + 0.06, NEW_D + 0.06, f);
    L.ring(cx, y + NEW_FH, 0, w + 0.06, NEW_D + 0.06, f);
    // kolon aksları
    const bays = Math.round(w / bayW);
    for (let b = 0; b <= bays; b++) {
      const x = xL + b * bayW;
      L.seg([x, y, zF], [x, y + NEW_FH, zF], f);
      L.seg([x, y, -zF], [x, y + NEW_FH, -zF], f);
    }
    for (const z of [-zF / 3, zF / 3]) {
      L.seg([xR, y, z], [xR, y + NEW_FH, z], f);
      L.seg([xL, y, z], [xL, y + NEW_FH, z], f);
    }
    for (const z of [-zF, zF]) {
      L.seg([xR, y, z], [xR, y + NEW_FH, z], f);
    }
    // ön cephe: denizlik + doğrama orta kayıtları
    L.seg([xL, y + 0.07, zF], [xR, y + 0.07, zF], f);
    for (let b = 0; b < bays; b++) L.seg([xL + (b + 0.5) * bayW, y + 0.07, zF], [xL + (b + 0.5) * bayW, y + NEW_FH, zF], f);
    // yan cephe denizliği
    L.seg([xR, y + 0.07, -zF], [xR, y + 0.07, zF], f);
    // ön balkon şeridi (3., 5. katlar)
    if (!setback && f % 2 === 1) {
      L.poly([[xL + bayW, y, zF], [xL + bayW, y, zF + 0.16], [xR - bayW, y, zF + 0.16], [xR - bayW, y, zF]], f);
      L.seg([xL + bayW, y + 0.09, zF + 0.16], [xR - bayW, y + 0.09, zF + 0.16], f);
    }
  }
  // teras korkuluğu (geri çekilmiş katın önünde)
  const ty = (NEW_FLOORS - 2) * NEW_FH;
  const xRt = NEW_W / 2;
  const xTer = xRt - bayW * 2;
  L.poly([[xTer, ty + 0.09, -NEW_D / 2], [xRt, ty + 0.09, -NEW_D / 2], [xRt, ty + 0.09, NEW_D / 2], [xTer, ty + 0.09, NEW_D / 2]], NEW_FLOORS - 2);
  // çatı: parapet + teknik hacim
  const top = NEW_FLOORS * NEW_FH;
  L.box(-bayW * 1.6, top, -0.12, 0.42, 0.18, 0.36, NEW_FLOORS - 1);

  // sıcak pencereler: rastgele bir alt küme, sırayla yanar (ayrı additive mesh)
  const W = { pos: [] as number[], floor: [] as number[], rand: [] as number[] };
  const quad = (a: number[], b: number[], c: number[], d: number[], f: number, r: number) => {
    W.pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) {
      W.floor.push(f);
      W.rand.push(r);
    }
  };
  for (let f = 0; f < NEW_FLOORS; f++) {
    const y0 = f * NEW_FH + 0.1;
    const y1 = (f + 1) * NEW_FH - 0.04;
    const setback = f >= NEW_FLOORS - 2;
    const w = setback ? NEW_W - bayW * 2 : NEW_W;
    const xL = (setback ? -bayW : 0) - w / 2;
    const bays = Math.round(w / bayW);
    for (let b = 0; b < bays; b++) {
      if (hash(f, b, 3) < 0.55) continue;
      const x0 = xL + b * bayW + 0.05;
      const x1 = x0 + bayW - 0.1;
      quad([x0, y0, zF + 0.002], [x1, y0, zF + 0.002], [x1, y1, zF + 0.002], [x0, y1, zF + 0.002], f, hash(f, b, 9) * 0.9);
    }
    const xR = xL + w;
    for (let s = 0; s < 3; s++) {
      if (hash(f, s, 5) < 0.6) continue;
      const z0 = -zF + s * (NEW_D / 3) + 0.05;
      const z1 = z0 + NEW_D / 3 - 0.1;
      quad([xR + 0.002, y0, z1], [xR + 0.002, y0, z0], [xR + 0.002, y1, z0], [xR + 0.002, y1, z1], f, hash(f, s, 11) * 0.9);
    }
  }
  const win = new BufferGeometry();
  win.setAttribute("position", new Float32BufferAttribute(W.pos, 3));
  win.setAttribute("aFloor", new Float32BufferAttribute(W.floor, 1));
  win.setAttribute("aRand", new Float32BufferAttribute(W.rand, 1));
  return { lines: L.build(), windows: win };
}

// ---------------------------------------------------------------- kule vinç
function craneGeometry() {
  const mast = new Lines();
  const s = 0.13;
  const step = 0.22;
  const n = Math.round(MAST_H / step);
  const corners: [number, number][] = [[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]];
  for (const [x, z] of corners) mast.seg([x, 0, z], [x, MAST_H, z]);
  for (let i = 0; i < n; i++) {
    const y0 = i * step;
    const y1 = y0 + step;
    for (let c = 0; c < 4; c++) {
      const [ax, az] = corners[c];
      const [bx, bz] = corners[(c + 1) % 4];
      mast.seg([ax, y0, az], [bx, y1, bz]); // kafes çaprazı
    }
    mast.ring(0, y1, 0, s, s);
  }
  // temel bloğu
  mast.box(0, 0, 0, 0.5, 0.06, 0.5);

  // dönen kısım: jib (-x), karşı jib (+x), kule başı, gergi halatları
  const jib = new Lines();
  const y = MAST_H;
  const h = 0.12;
  jib.box(0, y, 0, 0.22, 0.14, 0.2); // kabin / döner tabla
  const jt = -JIB_L;
  jib.seg([0, y + 0.14, -0.05], [jt, y + 0.14, -0.05]);
  jib.seg([0, y + 0.14, 0.05], [jt, y + 0.14, 0.05]);
  jib.seg([0, y + 0.14 + h, 0], [jt, y + 0.14 + h * 0.4, 0]);
  const segs = 14;
  for (let i = 0; i < segs; i++) {
    const x0 = (jt * i) / segs;
    const x1 = (jt * (i + 1)) / segs;
    const top0 = y + 0.14 + h - (h * 0.6 * i) / segs;
    const top1 = y + 0.14 + h - (h * 0.6 * (i + 1)) / segs;
    jib.seg([x0, y + 0.14, -0.05], [x1, top1, 0]);
    jib.seg([x1, top1, 0], [x1, y + 0.14, 0.05]);
    jib.seg([x1, y + 0.14, -0.05], [x1, y + 0.14, 0.05]);
    if (i === 0) jib.seg([x0, top0, 0], [x0, y + 0.14, 0]);
  }
  const cj = 0.75;
  jib.seg([0, y + 0.14, -0.05], [cj, y + 0.14, -0.05]);
  jib.seg([0, y + 0.14, 0.05], [cj, y + 0.14, 0.05]);
  jib.box(cj - 0.16, y + 0.02, 0, 0.22, 0.14, 0.16); // karşı ağırlık
  const apex: [number, number, number] = [0, y + 0.62, 0];
  jib.poly([[-0.06, y + 0.14, 0], apex, [0.06, y + 0.14, 0]]);
  jib.seg(apex, [jt * 0.62, y + 0.14 + h * 0.63, 0]);
  jib.seg(apex, [jt, y + 0.14 + h * 0.4, 0]);
  jib.seg(apex, [cj, y + 0.14, 0]);

  // araba (trolley) + kanca: yerel orijin arabada; halat birim boy (y ölçeği ile uzar)
  const trolley = new Lines();
  trolley.box(0, -0.035, 0, 0.1, 0.035, 0.12);
  const cable = new Lines();
  cable.seg([-0.012, 0, 0], [-0.012, -1, 0]);
  cable.seg([0.012, 0, 0], [0.012, -1, 0]);

  // yük: bir döşeme plakası + sapanlar (kanca noktası orijinde)
  const load = new Lines();
  const sw = NEW_W - 0.1;
  const sd = NEW_D - 0.1;
  load.poly([[0, -0.03, 0], [0.025, -0.07, 0], [-0.025, -0.07, 0]], 0, true);
  load.ring(0, -0.5, 0, sw, sd);
  load.ring(0, -0.53, 0, sw, sd);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) load.seg([0, -0.07, 0], [(sx * sw) / 2, -0.5, (sz * sd) / 2]);
  return { mast: mast.build(), jib: jib.build(), trolley: trolley.build(), cable: cable.build(), load: load.build() };
}

// ---------------------------------------------------------------- çevre: zemin, komşu yapılar, İstanbul silueti
function contextGeometry() {
  const grid = new Lines();
  const size = 9;
  const stepG = 0.45;
  for (let v = -size / 2; v <= size / 2 + 1e-6; v += stepG) {
    grid.seg([-size / 2, 0, v], [size / 2, 0, v]);
    grid.seg([v, 0, -size / 2], [v, 0, size / 2]);
  }

  // parsel sınırı ve ölçü çizgileri
  const plot = new Lines();
  plot.ring(0, 0.002, 0, 2.4, 2.0);
  plot.seg([-1.2, 0.002, 1.25], [1.2, 0.002, 1.25]);
  for (const x of [-1.2, 1.2]) plot.seg([x, 0.002, 1.18], [x, 0.002, 1.32]);
  plot.seg([1.45, 0.002, -1.0], [1.45, 0.002, 1.0]);
  for (const z of [-1.0, 1.0]) plot.seg([1.38, 0.002, z], [1.52, 0.002, z]);

  // komşu yapılar: alçak, sönük
  const near = new Lines();
  const spots: [number, number, number, number, number][] = [
    [-2.6, -0.4, 0.9, 0.9, 1.0],
    [-2.5, 1.5, 0.8, 0.6, 0.8],
    [-0.6, -2.4, 1.2, 0.9, 1.3],
    [1.2, -2.6, 0.9, 1.1, 0.7],
    [2.9, 0.6, 0.8, 1.0, 1.1],
    [2.8, 2.2, 0.9, 0.7, 0.6],
    [-3.2, -2.3, 0.7, 0.8, 0.9],
    [0.4, 2.8, 1.1, 0.7, 0.55],
  ];
  for (const [x, z, w, d, hh] of spots) {
    const fl = Math.max(2, Math.round(hh / 0.3));
    near.box(x, 0, z, w, hh, d);
    for (let i = 1; i < fl; i++) near.ring(x, (hh * i) / fl, z, w, d);
  }

  // İstanbul silueti (uzak düzlem, z sabit): kubbeler, minareler, kule, tepe yapıları
  const sky = new Lines();
  const Z = -6;
  const arc = (cx: number, by: number, r: number, k = 0.9) => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI - (Math.PI * i) / 16;
      pts.push([cx + Math.cos(a) * r, by + Math.sin(a) * r * k, Z]);
    }
    sky.poly(pts);
  };
  const minaret = (x: number, h: number) => {
    const w = 0.035;
    sky.poly([[x - w, 0, Z], [x - w, h, Z], [x, h + 0.22, Z], [x + w, h, Z], [x + w, 0, Z]]);
    sky.seg([x - w * 1.8, h * 0.72, Z], [x + w * 1.8, h * 0.72, Z]);
  };
  const mosque = (cx: number, s: number) => {
    sky.poly([[cx - 0.9 * s, 0, Z], [cx - 0.9 * s, 0.45 * s, Z], [cx + 0.9 * s, 0.45 * s, Z], [cx + 0.9 * s, 0, Z]]);
    arc(cx - 0.52 * s, 0.45 * s, 0.22 * s);
    arc(cx + 0.52 * s, 0.45 * s, 0.22 * s);
    sky.poly([[cx - 0.5 * s, 0.45 * s, Z], [cx - 0.5 * s, 0.62 * s, Z], [cx + 0.5 * s, 0.62 * s, Z], [cx + 0.5 * s, 0.45 * s, Z]]);
    arc(cx, 0.62 * s, 0.48 * s, 0.85);
    sky.seg([cx, 0.62 * s + 0.41 * s, Z], [cx, 0.62 * s + 0.55 * s, Z]);
    for (const m of [-1.05, -0.95, 0.95, 1.05]) minaret(cx + m * s, (Math.abs(m) > 1 ? 1.05 : 1.25) * s);
  };
  // yer çizgisi
  sky.seg([-9, 0, Z], [9, 0, Z]);
  mosque(-3.1, 1.15);
  mosque(4.6, 0.8);
  // Galata benzeri silindir kule
  const gx = 1.2;
  sky.poly([[gx - 0.18, 0, Z], [gx - 0.18, 1.25, Z], [gx - 0.22, 1.3, Z], [gx - 0.22, 1.42, Z], [gx + 0.22, 1.42, Z], [gx + 0.22, 1.3, Z], [gx + 0.18, 1.25, Z], [gx + 0.18, 0, Z]]);
  sky.poly([[gx - 0.22, 1.42, Z], [gx, 1.95, Z], [gx + 0.22, 1.42, Z]]);
  // basamaklı konut dokusu
  let x = -8.5;
  let i = 0;
  while (x < 8.5) {
    const w = 0.35 + hash(i, 1) * 0.5;
    const h = 0.25 + hash(i, 2) * 0.55;
    const skip = (x > -4.3 && x < -1.9) || (x > 0.9 && x < 1.5) || (x > 3.7 && x < 5.5);
    if (!skip) sky.poly([[x, 0, Z], [x, h, Z], [x + w, h, Z], [x + w, 0, Z]]);
    x += w + 0.04;
    i++;
  }
  return { grid: grid.build(), plot: plot.build(), near: near.build(), sky: sky.build() };
}

// ---------------------------------------------------------------- sahne
function Transformation({ onPhase }: { onPhase: (p: number, progress: number) => void }) {
  const { camera, pointer } = useThree();
  const geo = useMemo(() => ({ old: oldBuilding(), neu: newBuilding(), crane: craneGeometry(), ctx: contextGeometry() }), []);
  const mats = useMemo(
    () => ({
      old: floorMaterial(STONE, { opacity: 0.9 }),
      cracks: floorMaterial(RUST),
      neu: floorMaterial(GILT),
      windows: floorMaterial(WARM, { additive: true, opacity: 0.26 }),
      // vinç parçaları: temel opaklık × görünürlük
      crane: [0.7, 0.8, 0.9, 0.55, 1].map((base) => {
        const m = new LineBasicMaterial({ color: GILT, transparent: true, opacity: 0, depthWrite: false });
        m.userData.base = base;
        return m;
      }),
    }),
    [],
  );
  useEffect(
    () => () => {
      [mats.old, mats.cracks, mats.neu, mats.windows, ...mats.crane].forEach((m) => m.dispose());
      for (const group of Object.values(geo)) for (const g of Object.values(group)) g.dispose();
    },
    [geo, mats],
  );

  const live = useRef(mats);
  const scan = useRef<Group>(null);
  const scanMat = useRef<LineBasicMaterial>(null);
  const craneRoot = useRef<Group>(null);
  const jib = useRef<Group>(null);
  const trolley = useRef<Group>(null);
  const cable = useRef<Group>(null);
  const load = useRef<Group>(null);
  const plotMat = useRef<LineBasicMaterial>(null);
  const clock = useRef(0);
  const phase = useRef(-1);
  const look = useMemo(() => new Vector3(0.1, 0.55, 0), []);
  const par = useRef({ x: 0, y: 0 });
  const hookWorld = useMemo(() => new Vector3(), []);

  const scanGeo = useMemo(() => {
    const L = new Lines();
    L.ring(0, 0, 0, OLD_W + 0.22, OLD_D + 0.22);
    for (const sx of [-1, 1]) L.seg([(sx * (OLD_W + 0.22)) / 2, 0, OLD_D / 2 + 0.11], [(sx * (OLD_W + 0.42)) / 2, 0, OLD_D / 2 + 0.11]);
    return L.build();
  }, []);
  useEffect(() => () => scanGeo.dispose(), [scanGeo]);

  useFrame((_, delta) => {
    clock.current = (clock.current + Math.min(delta, 0.05)) % LOOP; // sekme dönüşünde sıçrama olmasın
    const t = clock.current;
    const m = live.current; // malzemeler: kare başına uniform güncellenir

    let k = 0;
    const tDemo = (k += T_OLD);
    const tPrep = (k += T_DEMO);
    const tBuild = (k += T_PREP);
    const tFinish = (k += T_BUILD);
    const tHold = (k += T_FINISH);
    const tReset = (k += T_HOLD);

    // --- eski bina
    const resetK = ease(span(t, tReset, LOOP));
    m.old.uniforms.uBuild.value = t < tDemo ? OLD_FLOORS : t < tReset ? OLD_FLOORS * (1 - span(t, tDemo, tPrep)) : OLD_FLOORS;
    m.old.uniforms.uDrop.value = -0.35;
    m.old.uniforms.uOpacity.value = t >= tReset ? 0.9 * resetK : 0.9;
    // tarama halkası tabandan çatıya çıkar; çatlaklar o geçtikçe belirir
    const scanK = span(t, 0.4, T_OLD - 0.5);
    const scanY = ease(scanK) * (OLD_FLOORS * OLD_FH + 0.3);
    if (scan.current) scan.current.position.y = scanY;
    if (scanMat.current) scanMat.current.opacity = Math.sin(Math.PI * scanK) * 0.9;
    m.cracks.uniforms.uBuild.value = m.old.uniforms.uBuild.value;
    m.cracks.uniforms.uDrop.value = -0.35;
    const crackIn = t < tDemo ? clamp01(scanY / 1.0 - 0.1) : 1;
    m.cracks.uniforms.uOpacity.value = t >= tReset ? 0 : crackIn * (0.65 + 0.35 * Math.sin(t * 5.5));

    // --- yeni bina
    const bt = t - tBuild;
    let built = 0;
    if (t >= tBuild && t < tFinish) {
      const fi = Math.floor(bt / FLOOR_T);
      const u = (bt - fi * FLOOR_T) / FLOOR_T;
      built = fi + ease(span(u, 0.5, 0.72));
    } else if (t >= tFinish) built = NEW_FLOORS;
    m.neu.uniforms.uBuild.value = built;
    m.neu.uniforms.uDrop.value = 0.12;
    m.windows.uniforms.uBuild.value = built;
    m.windows.uniforms.uDrop.value = 0.12;
    m.windows.uniforms.uLights.value = t < tFinish ? 0 : span(t, tFinish + 0.2, tHold + 1.2);
    const fadeOut = t >= tReset ? 1 - resetK : 1;
    m.neu.uniforms.uOpacity.value = fadeOut;
    m.windows.uniforms.uOpacity.value = 0.26 * fadeOut;
    if (plotMat.current) plotMat.current.opacity = 0.12 + 0.3 * ease(span(t, tPrep, tBuild)) * fadeOut;

    // --- vinç: hazırlıkta belirir, bitişte çekilir
    const craneA = t < tPrep ? 0 : t < tBuild ? ease(span(t, tPrep, tBuild)) : t < tFinish ? 1 : 1 - ease(span(t, tFinish, tFinish + 1.1));
    for (const c of m.crane) c.opacity = craneA * c.userData.base;
    if (craneRoot.current) craneRoot.current.visible = craneA > 0.01;

    // jib açısı / kanca kotu: her kat için al → döndür → indir → bırak → kaldır → geri dön
    let angle = PICKUP;
    let hookY = MAST_H - 0.5;
    let carrying = false;
    if (t >= tBuild && t < tFinish) {
      const floorIdx = Math.floor(bt / FLOOR_T);
      const u = (bt - floorIdx * FLOOR_T) / FLOOR_T;
      const landY = (floorIdx + 1) * NEW_FH + 0.53;
      const highY = Math.max(landY + 0.35, NEW_FLOORS * NEW_FH + 0.95);
      if (u < 0.32) {
        angle = PICKUP + (AIM - PICKUP) * ease(u / 0.32);
        hookY = highY;
        carrying = true;
      } else if (u < 0.52) {
        angle = AIM;
        hookY = highY + (landY - highY) * ease((u - 0.32) / 0.2);
        carrying = true;
      } else if (u < 0.66) {
        angle = AIM;
        hookY = landY;
        carrying = u < 0.6;
      } else {
        const r = ease((u - 0.66) / 0.34);
        angle = AIM + (PICKUP - AIM) * r;
        hookY = landY + (highY - landY) * Math.min(1, r * 1.6);
      }
    } else if (t >= tFinish) {
      angle = AIM + (PICKUP - AIM) * ease(span(t, tFinish, tFinish + 1.1));
    } else {
      angle = PICKUP + Math.sin(t * 0.6) * 0.05;
    }
    if (jib.current) jib.current.rotation.y = angle;
    if (trolley.current) trolley.current.position.x = -REACH;
    const cableTop = MAST_H + 0.1;
    if (cable.current) cable.current.scale.y = Math.max(0.01, cableTop - hookY);
    if (load.current && trolley.current) {
      trolley.current.getWorldPosition(hookWorld);
      load.current.position.set(hookWorld.x, hookY, hookWorld.z);
      load.current.rotation.y = angle - AIM;
      load.current.visible = carrying && craneA > 0.01;
    }

    // --- faz etiketi
    const p = t < tDemo ? 0 : t < tPrep ? 1 : t < tFinish ? 2 : 3;
    if (p !== phase.current) {
      phase.current = p;
      onPhase(p, t / LOOP);
    }

    // --- kamera: yavaş salınım + hafif imleç paralaksı
    par.current.x += (pointer.x - par.current.x) * 0.03;
    par.current.y += (pointer.y - par.current.y) * 0.03;
    const orbit = 0.62 + Math.sin(t * (Math.PI * 2) / LOOP) * 0.12 + par.current.x * 0.08;
    const R = 12.2;
    camera.position.set(Math.sin(orbit) * R, 4.3 + par.current.y * 0.35, Math.cos(orbit) * R);
    camera.lookAt(look);
  });

  return (
    <group position={[0, -1.25, 0]}>
      {/* çevre */}
      <lineSegments geometry={geo.ctx.sky}>
        <lineBasicMaterial color={GILT} transparent opacity={0.2} depthWrite={false} />
      </lineSegments>
      <lineSegments geometry={geo.ctx.grid}>
        <lineBasicMaterial color={GILT} transparent opacity={0.07} depthWrite={false} />
      </lineSegments>
      <lineSegments geometry={geo.ctx.near}>
        <lineBasicMaterial color={ASH} transparent opacity={0.13} depthWrite={false} />
      </lineSegments>
      <lineSegments geometry={geo.ctx.plot}>
        <lineBasicMaterial ref={plotMat} color={GILT} transparent opacity={0.12} depthWrite={false} />
      </lineSegments>

      {/* eski bina + tarama */}
      <lineSegments geometry={geo.old.lines} material={mats.old} />
      <lineSegments geometry={geo.old.cracks} material={mats.cracks} />
      <group ref={scan}>
        <lineSegments geometry={scanGeo}>
          <lineBasicMaterial ref={scanMat} color={GILT} transparent opacity={0} depthWrite={false} />
        </lineSegments>
      </group>

      {/* yeni bina */}
      <lineSegments geometry={geo.neu.lines} material={mats.neu} />
      <mesh geometry={geo.neu.windows} material={mats.windows} />

      {/* vinç */}
      <group ref={craneRoot} position={[CRANE_X, 0, CRANE_Z]} visible={false}>
        <lineSegments geometry={geo.crane.mast} material={mats.crane[0]} />
        <group ref={jib}>
          <lineSegments geometry={geo.crane.jib} material={mats.crane[1]} />
          <group ref={trolley} position={[-REACH, MAST_H + 0.14, 0]}>
            <lineSegments geometry={geo.crane.trolley} material={mats.crane[2]} />
            <group ref={cable} position={[0, -0.04, 0]}>
              <lineSegments geometry={geo.crane.cable} material={mats.crane[3]} />
            </group>
          </group>
        </group>
      </group>
      <group ref={load} visible={false}>
        <lineSegments geometry={geo.crane.load} material={mats.crane[4]} />
      </group>
    </group>
  );
}

export default function HeroScene({
  active,
  onReady,
  onFail,
}: {
  active: boolean;
  onReady: () => void;
  onFail: () => void;
}) {
  const [phase, setPhase] = useState(0);
  return (
    <div className="absolute inset-0">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [6, 3.5, 7.4], fov: 30 }}
        gl={{ antialias: true, powerPreference: "low-power", alpha: true }}
        frameloop={active ? "always" : "never"}
        onCreated={({ gl }) => {
          // Sürücü bağlamı düşürürse statik görsele dön
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            onFail();
          });
          requestAnimationFrame(() => onReady());
        }}
      >
        <Transformation onPhase={(p) => setPhase(p)} />
      </Canvas>
      {/* Süreç etiketi: dekoratif (kapsayıcı aria-hidden); metin hiyerarşisine girmez */}
      <ol className="pointer-events-none absolute right-8 top-10 hidden w-64 space-y-2.5 lg:block xl:right-12">
        {PHASES.map((label, i) => (
          <li
            key={label}
            className={`eyebrow flex items-center gap-3 transition-colors duration-500 ${i === phase ? "text-gilt" : "text-[#6f675b]"}`}
          >
            <span className={`h-px transition-all duration-700 ${i === phase ? "w-8 bg-gilt" : "w-3 bg-[#4a443b]"}`} />
            <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>
            <span className="truncate">{label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
