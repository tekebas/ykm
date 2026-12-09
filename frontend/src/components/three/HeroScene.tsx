"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, Object3D, type Group, type InstancedMesh, type Mesh } from "three";

/**
 * Dekoratif "dönüşüm" sahnesi: eski, alçak bloklar arasında yeni bir kule yükselir.
 * Maliyet bütçesi: 3 draw call (zemin + tek InstancedMesh + kule), gölge yok, Lambert malzeme,
 * dpr ≤ 1.5, görünür değilken frameloop="never".
 */
const TOWER_H = 3.2;
const GAP = 0.9;

function City() {
  const group = useRef<Group>(null);
  const blocks = useRef<InstancedMesh>(null);
  const tower = useRef<Mesh>(null);
  const rise = useRef(0);

  const items = useMemo(() => {
    const out: { x: number; z: number; h: number; color: string }[] = [];
    for (let x = -2; x <= 2; x++) {
      for (let z = -2; z <= 2; z++) {
        if (x === 0 && z === 0) continue; // merkez: yeni kule
        const n = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; // deterministik gürültü
        out.push({ x: x * GAP, z: z * GAP, h: 0.35 + n * 1.3, color: n > 0.82 ? "#a8a29e" : n > 0.4 ? "#d6d3d1" : "#e7e5e4" });
      }
    }
    return out;
  }, []);

  useLayoutEffect(() => {
    const mesh = blocks.current;
    if (!mesh) return;
    const o = new Object3D();
    const c = new Color();
    items.forEach((t, i) => {
      o.position.set(t.x, t.h / 2, t.z);
      o.scale.set(1, t.h, 1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c.set(t.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items]);

  useFrame((_, delta) => {
    const d = Math.min(delta, 0.05); // sekme dönüşünde sıçrama olmasın
    if (group.current) group.current.rotation.y += d * 0.07;
    if (tower.current && rise.current < 1) {
      rise.current = Math.min(1, rise.current + d * 0.55);
      const e = 1 - Math.pow(1 - rise.current, 3); // ease-out
      tower.current.scale.y = Math.max(0.001, e);
      tower.current.position.y = (TOWER_H * e) / 2;
    }
  });

  return (
    <group ref={group} position={[0, -1.05, 0]}>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[5.6, 5.6]} />
        <meshLambertMaterial color="#f5f5f4" />
      </mesh>
      <instancedMesh ref={blocks} args={[undefined, undefined, items.length]}>
        <boxGeometry args={[0.62, 1, 0.62]} />
        <meshLambertMaterial />
      </instancedMesh>
      <mesh ref={tower} scale={[1, 0.001, 1]}>
        <boxGeometry args={[0.72, TOWER_H, 0.72]} />
        <meshLambertMaterial color="#c2410c" />
      </mesh>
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
      camera={{ position: [6.4, 4.8, 7.4], fov: 35 }}
      gl={{ antialias: false, powerPreference: "low-power", alpha: true }}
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
      <ambientLight intensity={0.75} />
      <directionalLight position={[5, 8, 3]} intensity={1.15} />
      <City />
    </Canvas>
  );
}
