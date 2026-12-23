interface EloTrendProps {
  elo: number;
}

export function EloTrend({ elo }: EloTrendProps) {
  const delta = Math.round(elo - 600);

  if (delta > 0) {
    return (
      <span className="text-[11px] font-mono tabular-nums text-win">
        +{delta}
      </span>
    );
  }

  if (delta < 0) {
    return (
      <span className="text-[11px] font-mono tabular-nums text-loss">
        {delta}
      </span>
    );
  }

  return (
    <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
      ±0
    </span>
  );
}
