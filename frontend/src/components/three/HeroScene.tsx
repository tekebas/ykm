"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";

/** Dekoratif, düşük poligonlu "bina blokları" sahnesi. Gölge yok, tek ışık + ambient, dpr ≤ 1.5. */
function Blocks() {
  const group = useRef<Group>(null);
  const towers = useMemo(() => {
    const out: { x: number; z: number; h: number }[] = [];
    for (let x = -2; x <= 2; x++) {
      for (let z = -2; z <= 2; z++) {
        const h = 0.4 + Math.abs(Math.sin(x * 12.9898 + z * 78.233)) * 2.2;
        out.push({ x: x * 0.9, z: z * 0.9, h });
      }
    }
    return out;
  }, []);

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.08;
  });

  return (
    <group ref={group} position={[0, -1.2, 0]}>
      {towers.map((t, i) => (
        <mesh key={i} position={[t.x, t.h / 2, t.z]}>
          <boxGeometry args={[0.6, t.h, 0.6]} />
          <meshLambertMaterial color={i % 7 === 0 ? "#c2410c" : "#d6d3d1"} />
        </mesh>
      ))}
    </group>
  );
}

export default function HeroScene() {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [5, 4, 6], fov: 35 }}
      gl={{ antialias: false, powerPreference: "low-power", alpha: true }}
      frameloop="always"
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 8, 3]} intensity={1.1} />
      <Blocks />
    </Canvas>
  );
}
