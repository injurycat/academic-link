"use client";

interface RadarAxis {
  label: string;
  value: number; // 0-100
}

interface TruthfulnessRadarProps {
  axes: RadarAxis[];
  size?: number;
}

const LEVEL_LABELS = ["差", "一般", "良好", "优秀", "卓越"];
const LEVEL_COLORS = [
  "text-red-500",
  "text-amber-500",
  "text-slate-500",
  "text-brand",
  "text-green-600",
];

export default function TruthfulnessRadar({ axes, size = 280 }: TruthfulnessRadarProps) {
  const center = size / 2;
  const radius = (size / 2) - 40;
  const levels = 5;
  const n = axes.length;
  const angleStep = (2 * Math.PI) / n;

  // Compute average score
  const avg = Math.round(axes.reduce((s, a) => s + a.value, 0) / n);
  const levelIdx = Math.min(Math.floor(avg / 20), 4);

  // Helper to get point on polygon
  const getPoint = (index: number, value: number) => {
    const angle = angleStep * index - Math.PI / 2;
    const r = (value / 100) * radius;
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    };
  };

  // Build concentric polygon paths
  const levelPaths = Array.from({ length: levels }, (_, i) => {
    const pct = ((i + 1) / levels) * 100;
    const points = Array.from({ length: n }, (_, j) => getPoint(j, pct));
    return points.map((p) => `${p.x},${p.y}`).join(" ");
  });

  // Build data polygon
  const dataPoints = axes.map((a, i) => getPoint(i, a.value));
  const dataPath = dataPoints.map((p) => `${p.x},${p.y}`).join(" ");

  // Build axis lines
  const axisLines = Array.from({ length: n }, (_, i) => getPoint(i, 100));

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Grid polygons */}
        {levelPaths.map((path, i) => (
          <polygon
            key={i}
            points={path}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={i === levels - 1 ? 1.5 : 0.5}
            opacity={0.6}
          />
        ))}

        {/* Axis lines */}
        {axisLines.map((p, i) => (
          <line
            key={i}
            x1={center}
            y1={center}
            x2={p.x}
            y2={p.y}
            stroke="#e2e8f0"
            strokeWidth={0.5}
            opacity={0.6}
          />
        ))}

        {/* Data polygon */}
        <polygon
          points={dataPath}
          fill="var(--brand)"
          fillOpacity={0.15}
          stroke="var(--brand)"
          strokeWidth={2}
        />

        {/* Data points */}
        {dataPoints.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={4}
            fill="var(--brand)"
            stroke="white"
            strokeWidth={2}
          />
        ))}

        {/* Labels */}
        {axes.map((a, i) => {
          const p = getPoint(i, 120);
          const isLeft = p.x < center - 10;
          const isRight = p.x > center + 10;
          const anchor = isLeft ? "end" : isRight ? "start" : "middle";
          return (
            <text
              key={i}
              x={p.x}
              y={p.y}
              textAnchor={anchor}
              dominantBaseline="middle"
              className="text-xs fill-slate-600"
            >
              {a.label}
              <tspan className="fill-slate-400" dx={4}>
                {a.value}
              </tspan>
            </text>
          );
        })}

        {/* Center score */}
        <text
          x={center}
          y={center}
          textAnchor="middle"
          dominantBaseline="middle"
          className="text-2xl font-bold fill-slate-900"
        >
          {avg}
        </text>
      </svg>

      {/* Level indicator */}
      <div className="mt-2 text-center">
        <span className={`text-sm font-semibold ${LEVEL_COLORS[levelIdx]}`}>
          {LEVEL_LABELS[levelIdx]}
        </span>
        <span className="text-xs text-slate-400 ml-1">数据真实性评分</span>
      </div>
    </div>
  );
}
