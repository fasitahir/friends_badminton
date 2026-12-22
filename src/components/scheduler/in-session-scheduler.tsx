"use client";

import { useState, useTransition } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Armchair,
  Check,
  CheckCircle2,
  Save,
  Scale,
  Shuffle,
  Zap,
} from "lucide-react";
import { generateSessionSchedule, type ScheduleSummary, type ScheduledMatch } from "@/lib/scheduler";
import { saveSessionSchedule } from "@/app/actions/schedule";
import type { Player } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EloBadge } from "@/components/ui/elo-badge";
import { PlayerLeftIcon } from "@/components/players/player-left-icon";
import { cn } from "@/lib/utils";

function PlayerToggle({
  player,
  selected,
  onToggle,
}: {
  player: Player;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={selected}
      className={cn(
        "relative flex items-center gap-2.5 px-3 py-2.5 min-h-12 border text-left transition-[color,background-color,border-color] duration-150 w-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        selected
          ? "border-accent bg-accent/10"
          : "border-border bg-card hover:border-ring hover:bg-muted/40",
        player.has_left && "opacity-65"
      )}
      style={{ borderRadius: "var(--radius)" }}
    >
      {selected && (
        <span
          className="absolute top-1.5 right-1.5 size-4 bg-accent flex items-center justify-center text-accent-foreground"
          style={{ borderRadius: "var(--radius-sm)" }}
          aria-hidden="true"
        >
          <Check className="size-3" strokeWidth={2.5} />
        </span>
      )}
      <div className="flex flex-col gap-1 min-w-0 flex-1 pr-4">
        <div className="flex items-center gap-1">
          <span className="text-xs font-semibold truncate text-foreground">{player.name}</span>
          {player.has_left && <PlayerLeftIcon leftAt={player.left_at} size="sm" />}
        </div>
        <EloBadge elo={player.elo_rating ?? 600} size="xs" showValue />
      </div>
    </button>
  );
}

function CompactMatchCard({ match }: { match: ScheduledMatch }) {
  const eloDiff = Math.abs(match.pair1.combinedElo - match.pair2.combinedElo);
  const fairnessLabel = eloDiff < 100 ? "Very Fair" : eloDiff < 200 ? "Fair" : "Mismatch";
  const fairnessColor =
    eloDiff < 100 ? "var(--color-win)" : eloDiff < 200 ? "var(--color-elo)" : "var(--color-temp)";

  return (
    <Card>
      <CardContent className="p-3">
        <div className="flex items-center gap-1.5 mb-2">
          <Badge variant="outline" className="text-[10px] font-mono font-bold h-5">
            #{match.matchNumber}
          </Badge>
          <span
            className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider ml-auto"
            style={{ color: fairnessColor }}
          >
            <Scale className="size-3" aria-hidden="true" />
            <span>{fairnessLabel}</span>
          </span>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="flex flex-col gap-0.5 min-w-0">
            {[match.pair1.player1, match.pair1.player2].map((p) => (
              <span key={p.id} className="text-xs font-medium truncate">
                {p.name}
              </span>
            ))}
          </div>
          <span className="text-[10px] font-mono font-bold text-muted-foreground">VS</span>
          <div className="flex flex-col gap-0.5 items-end min-w-0">
            {[match.pair2.player1, match.pair2.player2].map((p) => (
              <span key={p.id} className="text-xs font-medium truncate">
                {p.name}
              </span>
            ))}
          </div>
        </div>
        {match.sittingOut && (
          <p className="text-[11px] font-mono text-muted-foreground flex items-center justify-center gap-1 mt-2 pt-1.5 border-t border-border/60">
            <Armchair className="size-3" aria-hidden="true" />
            <span>{match.sittingOut.name} sits out</span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}

interface InSessionSchedulerProps {
  sessionId: string;
  allPlayers: Player[];
  onSaved: () => void;
  onCancel: () => void;
}

export function InSessionScheduler({
  sessionId,
  allPlayers,
  onSaved,
  onCancel,
}: InSessionSchedulerProps) {
  const [step, setStep] = useState<"select" | "preview">("select");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [schedule, setSchedule] = useState<ScheduleSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedPlayers = allPlayers.filter((p) => selectedIds.has(p.id));
  const pairCount = Math.floor(selectedPlayers.length / 2);
  const isOdd = selectedPlayers.length % 2 !== 0;

  const togglePlayer = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const generate = () => {
    if (selectedPlayers.length < 4) return;
    try {
      setSchedule(generateSessionSchedule(selectedPlayers));
      setStep("preview");
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate schedule.");
    }
  };

  const regenerate = () => {
    if (selectedPlayers.length < 4) return;
    try {
      setSchedule(generateSessionSchedule(selectedPlayers));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not regenerate schedule.");
    }
  };

  const handleSave = () => {
    if (!schedule) return;
    setError(null);
    startTransition(async () => {
      const matches = schedule.matches.map((m) => ({
        match_order: m.matchNumber,
        t1_player1_id: m.pair1.player1.id,
        t1_player2_id: m.pair1.player2.id,
        t2_player1_id: m.pair2.player1.id,
        t2_player2_id: m.pair2.player2.id,
        sitting_out_player_id: m.sittingOut?.id ?? null,
      }));
      const result = await saveSessionSchedule(sessionId, matches);
      if (result.error) {
        setError(result.error);
      } else {
        onSaved();
      }
    });
  };

  if (step === "select") {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-heading font-semibold">Who&apos;s playing today?</p>
            <p className="text-xs text-muted-foreground">
              Select present players to generate an Elo-balanced schedule
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {allPlayers.map((p) => (
            <PlayerToggle
              key={p.id}
              player={p}
              selected={selectedIds.has(p.id)}
              onToggle={() => togglePlayer(p.id)}
            />
          ))}
        </div>

        {selectedPlayers.length > 0 && (
          <div
            className="flex items-center flex-wrap gap-2 px-3 py-2 border border-border bg-secondary text-xs font-mono"
            style={{ borderRadius: "var(--radius)" }}
          >
            <span>
              <strong>{selectedPlayers.length}</strong> players →{" "}
              <strong>{pairCount}</strong> pairs →{" "}
              <strong>{(pairCount * (pairCount - 1)) / 2}</strong> matches
            </span>
            {isOdd && (
              <span
                className="inline-flex items-center gap-1 ml-auto"
                style={{ color: "var(--color-temp)" }}
              >
                <AlertTriangle className="size-3.5" aria-hidden="true" />
                <span>1 player rotates out</span>
              </span>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="text-xs font-mono text-destructive">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 h-10"
            onClick={() =>
              setSelectedIds(new Set(allPlayers.filter((p) => !p.has_left).map((p) => p.id)))
            }
          >
            Select Active
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1 h-10"
            onClick={() => setSelectedIds(new Set())}
          >
            Clear
          </Button>
          <Button
            size="sm"
            className="flex-1 h-10 gap-1.5"
            disabled={selectedPlayers.length < 4}
            onClick={generate}
          >
            <Zap className="size-3.5" aria-hidden="true" />
            <span>
              {selectedPlayers.length < 4
                ? `Need ${4 - selectedPlayers.length} more`
                : "Generate"}
            </span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        className="flex items-center flex-wrap gap-2.5 px-3 py-2.5 border border-border bg-secondary text-xs font-mono"
        style={{ borderRadius: "var(--radius)" }}
      >
        <span className="font-semibold text-foreground">{schedule!.matches.length} matches</span>
        <span className="text-muted-foreground">·</span>
        <span>{schedule!.pairs.length} pairs</span>
        <span className="text-muted-foreground">·</span>
        <span>
          avg Elo diff: <strong>{schedule!.averageEloDiff}</strong>
        </span>
        {schedule!.isBalanced && (
          <span className="ml-auto inline-flex items-center gap-1 text-win font-semibold">
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            <span>Balanced</span>
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {schedule!.playerMatchCounts.map(({ player, count }) => (
          <div
            key={player.id}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-card border border-border text-xs"
            style={{ borderRadius: "var(--radius-sm)" }}
          >
            <span className="font-medium">{player.name}</span>
            <Badge variant="secondary" className="text-[10px] font-mono h-4 px-1.5">
              {count}
            </Badge>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        {schedule!.matches.map((m) => (
          <CompactMatchCard key={m.matchNumber} match={m} />
        ))}
      </div>

      {error && (
        <p role="alert" className="text-xs font-mono text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 h-10 gap-1"
          onClick={() => setStep("select")}
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back</span>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="flex-1 h-10 gap-1"
          onClick={regenerate}
        >
          <Shuffle className="size-3.5" aria-hidden="true" />
          <span>Reshuffle</span>
        </Button>
        <Button
          size="sm"
          className="flex-1 h-10 gap-1.5"
          disabled={isPending}
          onClick={handleSave}
        >
          <Save className="size-3.5" aria-hidden="true" />
          <span>{isPending ? "Saving..." : "Save Schedule"}</span>
        </Button>
      </div>
    </div>
  );
}
