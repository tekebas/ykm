/** Hafif, sunucuda üretilen SVG silüet: 3D'nin statik karşılığı (mobil, WebGL yok, reduced-motion). */
const BUILDINGS = [
  { x: 20, w: 70, h: 120 },
  { x: 98, w: 56, h: 90 },
  { x: 162, w: 80, h: 150 },
  { x: 250, w: 64, h: 230, brand: true },
  { x: 322, w: 76, h: 110 },
  { x: 406, w: 60, h: 140 },
  { x: 474, w: 90, h: 100 },
  { x: 572, w: 52, h: 130 },
];

export function SkylineArt({ className = "" }: { className?: string }) {
  const ground = 360;
  return (
    <svg viewBox="0 0 640 480" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="ykm-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fafaf9" />
          <stop offset="1" stopColor="#e7e5e4" />
        </linearGradient>
      </defs>
      <rect width="640" height="480" fill="url(#ykm-sky)" />
      <rect y={ground} width="640" height="120" fill="#d6d3d1" />
      {BUILDINGS.map((b) => (
        <g key={b.x}>
          <rect x={b.x} y={ground - b.h} width={b.w} height={b.h} fill={b.brand ? "#c2410c" : "#a8a29e"} />
          {Array.from({ length: Math.floor((b.h - 20) / 26) }).flatMap((_, row) =>
            Array.from({ length: Math.floor((b.w - 12) / 18) }).map((__, col) => (
              <rect
                key={`${row}-${col}`}
                x={b.x + 10 + col * 18}
                y={ground - b.h + 14 + row * 26}
                width="9"
                height="13"
                fill={b.brand ? "#fed7aa" : "#f5f5f4"}
                opacity={(row + col) % 3 === 0 ? 0.55 : 0.95}
              />
            )),
          )}
        </g>
      ))}
      {/* vinç: dönüşüm vurgusu */}
      <g stroke="#44403c" strokeWidth="4" fill="none">
        <path d={`M300 ${ground - 230} V60 M240 66 H420 M300 60 L380 66 M396 66 V110`} />
      </g>
    </svg>
  );
}
