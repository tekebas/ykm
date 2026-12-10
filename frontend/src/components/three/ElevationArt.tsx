/**
 * Soyut mimari cephe çizimi (sunucuda üretilen SVG, ~3 KB). Gerçek bir projeyi temsil etmez; markanın çizim
 * dilidir. 3D sahnenin statik karşılığıdır (mobil, WebGL yok, azaltılmış hareket).
 */
const W = 900;
const H = 640;
const BASE = H - 48;
const FH = 46; // kat yüksekliği

export function ElevationArt({ className = "", stroke = "#c9a878" }: { className?: string; stroke?: string }) {
  const bx = 150;
  const bw = 420;
  const floors = 10;
  const top = BASE - floors * FH;
  const bays = 6;
  const bayW = bw / bays;

  const cx = bx + bw + 26;
  const cw = 170;
  const cFloors = 6;
  const cTop = BASE - cFloors * FH;

  const windows: React.ReactNode[] = [];
  for (let f = 0; f < floors; f++) {
    for (let b = 0; b < bays; b++) {
      const x = bx + b * bayW + 9;
      const y = BASE - (f + 1) * FH + 9;
      const ww = bayW - 18;
      const hh = FH - 18;
      windows.push(
        <g key={`${f}-${b}`}>
          <rect x={x} y={y} width={ww} height={hh} />
          <line x1={x + ww / 2} y1={y} x2={x + ww / 2} y2={y + hh} strokeWidth={0.4} />
        </g>,
      );
    }
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax meet">
      <g className="draw" fill="none" stroke={stroke} strokeWidth={0.8} vectorEffect="non-scaling-stroke">
        <line x1={0} y1={BASE} x2={W} y2={BASE} strokeWidth={1.1} />
        {/* ana kütle */}
        <rect x={bx} y={top} width={bw} height={floors * FH} strokeWidth={1.1} />
        {Array.from({ length: floors - 1 }, (_, i) => (
          <line key={i} x1={bx} y1={BASE - (i + 1) * FH} x2={bx + bw} y2={BASE - (i + 1) * FH} strokeWidth={0.5} />
        ))}
        <g opacity={0.75}>{windows}</g>
        {/* çatı ve teras */}
        <line x1={bx - 12} y1={top} x2={bx + bw + 12} y2={top} strokeWidth={1.1} />
        <rect x={bx + bw * 0.12} y={top - 32} width={bw * 0.46} height={32} />
        {/* ikinci kütle */}
        <rect x={cx} y={cTop} width={cw} height={cFloors * FH} strokeWidth={1.1} />
        {Array.from({ length: cFloors - 1 }, (_, i) => (
          <line key={i} x1={cx} y1={BASE - (i + 1) * FH} x2={cx + cw} y2={BASE - (i + 1) * FH} strokeWidth={0.5} />
        ))}
        {[1, 2, 3].map((i) => (
          <line key={i} x1={cx + (i * cw) / 4} y1={cTop} x2={cx + (i * cw) / 4} y2={BASE} strokeWidth={0.4} />
        ))}
        {/* aks çizgileri ve balonları */}
        {Array.from({ length: bays + 1 }, (_, b) => {
          const x = bx + b * bayW;
          return (
            <g key={b} strokeWidth={0.5}>
              <line x1={x} y1={top - 92} x2={x} y2={top - 40} strokeDasharray="3 4" />
              <circle cx={x} cy={top - 104} r={10} />
              <text x={x} y={top - 100} fill={stroke} stroke="none" fontSize={10} textAnchor="middle" fontFamily="var(--font-sans)">
                {String.fromCharCode(65 + b)}
              </text>
            </g>
          );
        })}
        {/* kot ölçüsü */}
        <g strokeWidth={0.6}>
          <line x1={bx - 48} y1={top} x2={bx - 48} y2={BASE} />
          <line x1={bx - 55} y1={top} x2={bx - 41} y2={top} />
          <line x1={bx - 55} y1={BASE} x2={bx - 41} y2={BASE} />
          <line x1={bx} y1={BASE + 22} x2={bx + bw} y2={BASE + 22} />
          <line x1={bx} y1={BASE + 15} x2={bx} y2={BASE + 29} />
          <line x1={bx + bw} y1={BASE + 15} x2={bx + bw} y2={BASE + 29} />
        </g>
        <text
          x={bx - 60}
          y={(top + BASE) / 2}
          fill={stroke}
          stroke="none"
          fontSize={10}
          letterSpacing={2}
          textAnchor="middle"
          transform={`rotate(-90 ${bx - 60} ${(top + BASE) / 2})`}
          fontFamily="var(--font-sans)"
        >
          ± 0.00 / + 30.00
        </text>
      </g>
    </svg>
  );
}
