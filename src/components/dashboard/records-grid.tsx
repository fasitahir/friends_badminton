import Link from "next/link";
import {
  Trophy,
  Zap,
  TrendingUp,
  Star,
  Swords,
  Users,
  Activity,
  TrendingDown,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { RecordEntry, Records } from "@/lib/supabase/types";

const recordCards: Array<{
  key: keyof Records;
  title: string;
  description: string;
  suffix: string;
  Icon: React.ElementType;
  accentColor: string | null;
}> = [
  {
    key: "mostSetsWon",
    title: "Most Sets Won",
    description: "All-time wins leader",
    suffix: "wins",
    Icon: Trophy,
    accentColor: "var(--color-elo)",
  },
  {
    key: "longestWinStreak",
    title: "Win Streak",
    description: "Consecutive sets won",
    suffix: "sets",
    Icon: Zap,
    accentColor: "var(--accent)",
  },
  {
    key: "bestWinRate",
    title: "Best Win Rate",
    description: "Min 10 sets played",
    suffix: "%",
    Icon: TrendingUp,
    accentColor: "var(--color-win)",
  },
  {
    key: "highestElo",
    title: "Highest Elo",
    description: "Current rating leaders",
    suffix: "pts",
    Icon: Star,
    accentColor: "var(--color-elo)",
  },
  {
    key: "biggestMarginWin",
    title: "Biggest Margin",
    description: "Largest winning margin",
    suffix: "pts",
    Icon: Swords,
    accentColor: null,
  },
  {
    key: "bestDuo",
    title: "Best Duo",
    description: "Top pair win rate · min 5 sets",
    suffix: "%",
    Icon: Users,
    accentColor: null,
  },
  {
    key: "mostSetsPlayed",
    title: "Most Active",
    description: "Most sets played",
    suffix: "sets",
    Icon: Activity,
    accentColor: null,
  },
  {
    key: "longestLossStreak",
    title: "Longest Slump",
    description: "Consecutive sets lost",
    suffix: "sets",
    Icon: TrendingDown,
    accentColor: "var(--cold-stripe)",
  },
];

function RecordCard({
  title,
  description,
  suffix,
  Icon,
  accentColor,
  entries,
}: {
  title: string;
  description: string;
  suffix: string;
  Icon: React.ElementType;
  accentColor: string | null;
  entries: RecordEntry[];
}) {
  return (
    <div
      className="relative flex flex-col border border-border bg-card surface-card overflow-hidden"
      style={{ borderRadius: "var(--radius)" }}
    >
      {accentColor && (
        <span
          className="h-0.5 w-full block"
          style={{ backgroundColor: accentColor }}
          aria-hidden="true"
        />
      )}

      <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-border">
        <Icon
          className="size-4 shrink-0 text-muted-foreground"
          style={accentColor ? { color: accentColor } : undefined}
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-xs font-mono uppercase tracking-[0.15em] font-semibold text-foreground leading-none">
            {title}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1 leading-none">{description}</p>
        </div>
      </div>

      <div className="flex flex-col">
        {entries.length > 0 ? (
          entries.map((entry, index) => {
            const isLinked = Boolean(entry.href);
            const row = (
              <div
                className={cn(
                  "flex items-center gap-3 px-4 py-3 transition-colors",
                  isLinked && "hover:bg-muted/40 group cursor-pointer"
                )}
              >
                <span className="w-5 font-mono text-[11px] text-muted-foreground tabular-nums shrink-0">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block truncate text-sm font-medium text-foreground",
                      isLinked && "group-hover:text-accent transition-colors"
                    )}
                  >
                    {entry.label}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground font-mono">
                    {entry.detail}
                  </span>
                </div>
                <div className="shrink-0 flex items-center gap-1.5">
                  <div className="text-right tabular-nums">
                    <span className="block font-mono text-lg font-semibold leading-none text-foreground">
                      {entry.value}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                      {suffix}
                    </span>
                  </div>
                  {isLinked && (
                    <ChevronRight
                      className="size-3.5 text-muted-foreground/50 group-hover:text-accent transition-colors shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </div>
              </div>
            );

            return (
              <div key={entry.id} className="border-b border-border/60 last:border-b-0">
                {entry.href ? (
                  <Link
                    href={entry.href}
                    scroll={!entry.href.includes("#set-")}
                    className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    {row}
                  </Link>
                ) : (
                  row
                )}
              </div>
            );
          })
        ) : (
          <p className="px-4 py-6 text-xs font-mono uppercase tracking-wider text-muted-foreground">
            No data yet
          </p>
        )}
      </div>
    </div>
  );
}

export function RecordsGrid({ records }: { records: Records }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {recordCards.map((card) => (
        <RecordCard
          key={card.key}
          title={card.title}
          description={card.description}
          suffix={card.suffix}
          Icon={card.Icon}
          accentColor={card.accentColor}
          entries={records[card.key]}
        />
      ))}
    </div>
  );
}
