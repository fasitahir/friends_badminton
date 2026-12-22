import {
  Flame,
  Crown,
  Gem,
  Zap,
  Star,
  Target,
  CircleDot,
  Leaf,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getEloTier, type EloTierKey } from "@/lib/elo";

const TIER_ICONS: Record<EloTierKey, LucideIcon> = {
  legend: Flame,
  grandmaster: Crown,
  master: Gem,
  expert: Zap,
  club: Star,
  beginner: Target,
  rookie: CircleDot,
  backyard: Leaf,
};

export function EloBadge({
  elo,
  size = "sm",
  showValue = false,
  className,
}: {
  elo: number | null | undefined;
  size?: "xs" | "sm" | "md";
  showValue?: boolean;
  className?: string;
}) {
  const tier = getEloTier(elo);
  const Icon = TIER_ICONS[tier.key];
  const roundedElo = Math.round(elo ?? 600);

  return (
    <span
      className={cn(
        "inline-flex items-center font-mono uppercase tracking-wider border whitespace-nowrap shrink-0",
        size === "xs" && "gap-1 px-1.5 py-0.5 text-[10px] leading-none",
        size === "sm" && "gap-1 px-2 py-0.5 text-[11px] leading-tight",
        size === "md" && "gap-1.5 px-2.5 py-1 text-xs font-semibold",
        className
      )}
      style={{
        color: tier.token,
        borderColor: `color-mix(in oklch, ${tier.token} 35%, transparent)`,
        backgroundColor: `color-mix(in oklch, ${tier.token} 10%, transparent)`,
        borderRadius: "var(--radius-sm)",
      }}
    >
      <Icon
        className={cn(
          "shrink-0",
          size === "xs" && "size-2.5",
          size === "sm" && "size-3",
          size === "md" && "size-3.5"
        )}
        strokeWidth={2}
        aria-hidden="true"
      />
      <span>{showValue ? `${roundedElo} · ${tier.label}` : tier.label}</span>
    </span>
  );
}
