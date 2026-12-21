"use client";

/** Gráfico de barras simple en SVG. */
export function BarChart({ data, unit = "" }: { data: { label: string; value: number }[]; unit?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 320;
  const h = 150;
  const bw = w / data.length;
  return (
    <svg viewBox={`0 0 ${w} ${h + 20}`} className="w-full" role="img" aria-label="Gráfico de barras">
      {data.map((d, i) => {
        const bh = (d.value / max) * (h - 20);
        return (
          <g key={i}>
            <rect x={i * bw + bw * 0.18} y={h - bh} width={bw * 0.64} height={Math.max(bh, 1)} rx={4} fill={d.value ? "#a3e635" : "#3f3f46"} />
            <text x={i * bw + bw / 2} y={h - bh - 5} textAnchor="middle" fontSize="11" fill="#e4e4e7">
              {d.value ? `${d.value}${unit}` : ""}
            </text>
            <text x={i * bw + bw / 2} y={h + 14} textAnchor="middle" fontSize="10" fill="#a1a1aa">
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Gráfico de línea simple en SVG. */
export function LineChart({ data, unit = "" }: { data: { label: string; value: number }[]; unit?: string }) {
  if (data.length === 0) return null;
  const w = 320;
  const h = 160;
  const padX = 28;
  const padY = 20;
  const vals = data.map((d) => d.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = max - min || 1;
  const x = (i: number) => (data.length === 1 ? w / 2 : padX + (i * (w - padX * 2)) / (data.length - 1));
  const y = (v: number) => h - padY - ((v - min) / range) * (h - padY * 2);
  const path = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.value)}`).join(" ");
  const step = Math.ceil(data.length / 6);
  return (
    <svg viewBox={`0 0 ${w} ${h + 16}`} className="w-full" role="img" aria-label="Gráfico de evolución">
      <path d={path} fill="none" stroke="#a3e635" strokeWidth={2.5} />
      {data.map((d, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(d.value)} r={4} fill="#a3e635" />
          {(i % step === 0 || i === data.length - 1) && (
            <>
              <text x={x(i)} y={y(d.value) - 9} textAnchor="middle" fontSize="11" fill="#e4e4e7">
                {d.value}
                {unit}
              </text>
              <text x={x(i)} y={h + 12} textAnchor="middle" fontSize="10" fill="#a1a1aa">
                {d.label}
              </text>
            </>
          )}
        </g>
      ))}
    </svg>
  );
}
