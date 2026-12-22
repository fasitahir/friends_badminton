interface SparklineProps {
  data: number[];
  label?: string;
}

/**
 * Zero-dependency SVG polyline sparkline (replaces ~200KB Recharts bundle on / and /players).
 * Colors stroke semantically based on net Elo trend across the window.
 */
export function Sparkline({ data, label }: SparklineProps) {
  if (!data || data.length < 2) {
    return <div className="w-16 h-8 shrink-0" aria-hidden="true" />;
  }

  const width = 64;
  const height = 28;
  const pad = 3;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;

  const points = data
    .map((val, i) => {
      const x = pad + (i / (data.length - 1)) * (width - pad * 2);
      const y = height - pad - ((val - min) / span) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const delta = data[data.length - 1] - data[0];
  const strokeColor =
    delta > 2
      ? "var(--color-win)"
      : delta < -2
        ? "var(--color-loss)"
        : "var(--muted-foreground)";
  const lastCoords = points.split(" ").pop()?.split(",") ?? ["61", "14"];
  const trendText =
    delta > 2
      ? `Trending up by ${Math.round(delta)} Elo`
      : delta < -2
        ? `Trending down by ${Math.abs(Math.round(delta))} Elo`
        : "Steady Elo trend";

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label ?? trendText}
      className="w-16 h-7 shrink-0 overflow-visible opacity-85 group-hover:opacity-100 transition-opacity duration-150"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
      <circle
        cx={lastCoords[0]}
        cy={lastCoords[1]}
        r="2"
        fill={strokeColor}
      />
    </svg>
  );
}
