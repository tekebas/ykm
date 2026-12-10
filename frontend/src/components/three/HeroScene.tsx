"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BoxGeometry, BufferGeometry, EdgesGeometry, Float32BufferAttribute, type Group, type LineSegments } from "three";

/**
 * Dekoratif "dönüşüm" sahnesi, sitenin mimari çizim diliyle: eski alçak bloklar ince çizgiyle, ortada yeni
 * kule bronz çizgiyle yükselir. Dolgu, ışık, gölge yok.
 * Maliyet bütçesi: 3 draw call (zemin ızgarası + tüm blok kenarları tek LineSegments + kule),
 * dpr ≤ 1.5, görünür değilken frameloop="never".
 */
const TOWER_H = 3.4;
const GAP = 0.9;

/** Birden çok kutunun kenarlarını tek geometriye birleştirir (tek draw call). */
function mergedEdges(boxes: { x: number; z: number; w: number; h: number }[]) {
  const pos: number[] = [];
  for (const b of boxes) {
    const e = new EdgesGeometry(new BoxGeometry(b.w, b.h, b.w));
    const a = e.getAttribute("position");
    for (let i = 0; i < a.count; i++) pos.push(a.getX(i) + b.x, a.getY(i) + b.h / 2, a.getZ(i) + b.z);
    e.dispose();
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  return g;
}

function gridGeometry(size: number, step: number) {
  const pos: number[] = [];
  const h = size / 2;
  for (let v = -h; v <= h + 1e-6; v += step) {
    pos.push(-h, 0, v, h, 0, v, v, 0, -h, v, 0, h);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  return g;
}

function City() {
  const group = useRef<Group>(null);
  const tower = useRef<LineSegments>(null);
  const rise = useRef(0);

  const { blocks, grid, towerGeo } = useMemo(() => {
    const items: { x: number; z: number; w: number; h: number }[] = [];
    for (let x = -2; x <= 2; x++) {
      for (let z = -2; z <= 2; z++) {
        if (x === 0 && z === 0) continue; // merkez: yeni kule
        const n = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; // deterministik gürültü
        items.push({ x: x * GAP, z: z * GAP, w: 0.62, h: 0.3 + n * 1.2 });
      }
    }
    // Kule: kat çizgileriyle (her kat bir kutu)
    const fh = TOWER_H / 12;
    const tg = mergedEdges(Array.from({ length: 12 }, () => ({ x: 0, z: 0, w: 0.74, h: fh })));
    // Kat kutularını üst üste diz (kutu başına 12 kenar = 24 köşe)
    const p = tg.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.floor(i / 24) * fh);
    return { blocks: mergedEdges(items), grid: gridGeometry(6, 0.45), towerGeo: tg };
  }, []);

  useFrame((_, delta) => {
    const d = Math.min(delta, 0.05); // sekme dönüşünde sıçrama olmasın
    if (group.current) group.current.rotation.y += d * 0.05;
    if (tower.current && rise.current < 1) {
      rise.current = Math.min(1, rise.current + d * 0.4);
      const e = 1 - Math.pow(1 - rise.current, 3); // ease-out
      tower.current.scale.y = Math.max(0.001, e);
    }
  });

  return (
    <group ref={group} position={[0, -1.15, 0]}>
      <lineSegments geometry={grid}>
        <lineBasicMaterial color="#c9a878" transparent opacity={0.1} />
      </lineSegments>
      <lineSegments geometry={blocks}>
        <lineBasicMaterial color="#8f8678" transparent opacity={0.55} />
      </lineSegments>
      <lineSegments ref={tower} geometry={towerGeo} scale={[1, 0.001, 1]}>
        <lineBasicMaterial color="#c9a878" />
      </lineSegments>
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
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [6.2, 4.2, 7.2], fov: 32 }}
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
      <City />
    </Canvas>
  );
}
