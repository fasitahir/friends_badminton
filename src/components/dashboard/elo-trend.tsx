interface EloTrendProps {
  elo: number;
}

export function EloTrend({ elo }: EloTrendProps) {
  const delta = Math.round(elo - 600);

  if (delta > 0) {
    return (
      <span
        className="text-xs font-mono tabular-nums text-win"
        aria-label={`Up ${delta} Elo from base 600`}
      >
        +{delta}
      </span>
    );
  }

  if (delta < 0) {
    return (
      <span
        className="text-xs font-mono tabular-nums text-loss"
        aria-label={`Down ${Math.abs(delta)} Elo from base 600`}
      >
        {delta}
      </span>
    );
  }

  return (
    <span
      className="text-xs font-mono tabular-nums text-muted-foreground"
      aria-label="At 600 base Elo"
    >
      ±0
    </span>
  );
}
