"use client";

import { useState, useTransition } from "react";
import {
  Armchair,
  CalendarClock,
  CheckCircle2,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type { MatchWithDetails, PairWithPlayers, Player } from "@/lib/supabase/types";
import { deleteSessionSchedule } from "@/app/actions/schedule";
import { createPair } from "@/app/actions/teams-pairs";
import { InSessionScheduler } from "@/components/scheduler/in-session-scheduler";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { CourtTacticalBoard } from "@/components/brand/badminton-artifacts";
import { normalizePlayerKey, type PrefillMatch, type SessionScheduleRow } from "./types";

interface ScheduleTabProps {
  sessionId: string;
  schedule: SessionScheduleRow[];
  matches: MatchWithDetails[];
  pairs: PairWithPlayers[];
  allPlayers: Player[];
  isAdmin?: boolean;
  onScoreScheduledMatch: (prefill: PrefillMatch) => void;
  onChanged: () => void;
}

/**
 * Matches a scheduled pairing against recorded matches in this session so
 * players can see Played vs Up Next progress at a glance.
 */
function findRecordedGameForSchedule(
  row: SessionScheduleRow,
  matches: MatchWithDetails[],
  usedGameIds: Set<string>
) {
  const targetA = normalizePlayerKey(row.t1_player1_id, row.t1_player2_id);
  const targetB = normalizePlayerKey(row.t2_player1_id, row.t2_player2_id);

  for (const m of matches) {
    for (const g of m.games ?? []) {
      if (usedGameIds.has(g.id) || !g.pair1 || !g.pair2) continue;
      const gA = normalizePlayerKey(g.pair1.player1_id, g.pair1.player2_id);
      const gB = normalizePlayerKey(g.pair2.player1_id, g.pair2.player2_id);
      const direct = gA === targetA && gB === targetB;
      const flipped = gA === targetB && gB === targetA;
      if (direct || flipped) {
        usedGameIds.add(g.id);
        return {
          scoreA: direct ? g.pair1_score : g.pair2_score,
          scoreB: direct ? g.pair2_score : g.pair1_score,
          team1Won: direct
            ? g.winning_pair_id === g.pair1_id
            : g.winning_pair_id === g.pair2_id,
        };
      }
    }
  }
  return null;
}

export function ScheduleTab({
  sessionId,
  schedule,
  matches,
  pairs,
  allPlayers,
  isAdmin,
  onScoreScheduledMatch,
  onChanged,
}: ScheduleTabProps) {
  const [showGenerator, setShowGenerator] = useState(false);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleClearSchedule = () => {
    setError("");
    startTransition(async () => {
      const res = await deleteSessionSchedule(sessionId);
      if (res.error) setError(res.error);
      else onChanged();
    });
  };

  const ensurePairId = async (p1: string, p2: string): Promise<string | null> => {
    const key = normalizePlayerKey(p1, p2);
    const existing = pairs.find(
      (p) => normalizePlayerKey(p.player1_id, p.player2_id) === key
    );
    if (existing) return existing.id;

    const res = await createPair(sessionId, p1, p2);
    if (res.error || !res.pairId) {
      setError(res.error ?? "Could not prepare pair for scoring.");
      return null;
    }
    return res.pairId;
  };

  const handleScoreClick = async (row: SessionScheduleRow) => {
    setBusyRowId(row.id);
    setError("");
    const [pair1Id, pair2Id] = await Promise.all([
      ensurePairId(row.t1_player1_id, row.t1_player2_id),
      ensurePairId(row.t2_player1_id, row.t2_player2_id),
    ]);
    setBusyRowId(null);
    if (pair1Id && pair2Id) {
      onScoreScheduledMatch({ pair1Id, pair2Id });
    }
  };

  if (showGenerator) {
    return (
      <Card>
        <CardContent className="p-4 sm:p-5">
          <InSessionScheduler
            sessionId={sessionId}
            allPlayers={allPlayers}
            onSaved={() => {
              setShowGenerator(false);
              onChanged();
            }}
            onCancel={() => setShowGenerator(false)}
          />
        </CardContent>
      </Card>
    );
  }

  if (schedule.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center flex flex-col items-center gap-3">
          <CalendarClock className="size-8 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">No schedule planned yet</p>
            <p className="text-xs text-muted-foreground">
              Generate an Elo-balanced rotation so everyone plays fair matches.
            </p>
          </div>
          {isAdmin && (
            <Button onClick={() => setShowGenerator(true)} className="mt-2 gap-1.5 h-10">
              <Plus className="size-4" aria-hidden="true" />
              <span>Generate Schedule</span>
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  // Match scheduled rows against recorded session games
  const usedGameIds = new Set<string>();
  const annotated = schedule.map((row) => ({
    row,
    recorded: findRecordedGameForSchedule(row, matches, usedGameIds),
  }));
  const firstUnplayedIdx = annotated.findIndex((item) => !item.recorded);
  const completedCount = annotated.filter((item) => Boolean(item.recorded)).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-mono text-xs tabular-nums">
            {completedCount} / {schedule.length} played
          </Badge>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowGenerator(true)}
              className="h-9 gap-1.5"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Regenerate</span>
            </Button>

            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={isPending}
                    className="h-9 gap-1.5"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </Button>
                }
              />
              <AlertDialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
                <AlertDialogHeader>
                  <AlertDialogTitle className="font-heading">Clear Session Schedule?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This removes all {schedule.length} planned matchups from the Schedule tab. Recorded matches will not be affected.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleClearSchedule}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Clear Schedule
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="text-xs font-mono text-destructive bg-destructive/10 border border-destructive/30 px-3 py-2"
          style={{ borderRadius: "var(--radius)" }}
        >
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2.5">
        {annotated.map(({ row, recorded }, idx) => {
          const isUpNext = idx === firstUnplayedIdx;
          const t1Names = `${row.t1_player1?.name ?? "?"} & ${row.t1_player2?.name ?? "?"}`;
          const t2Names = `${row.t2_player1?.name ?? "?"} & ${row.t2_player2?.name ?? "?"}`;

          return (
            <Card
              key={row.id}
              className={
                isUpNext
                  ? "border-accent"
                  : recorded
                    ? "opacity-80"
                    : undefined
              }
            >
              <CardContent className="p-3.5 sm:p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-[11px] font-bold">
                      #{row.match_order}
                    </Badge>
                    {recorded && (
                      <Badge
                        variant="outline"
                        className="font-mono text-[10px] uppercase gap-1 bg-win/15 text-win border-win/30"
                      >
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                        <span>Played · {recorded.scoreA}–{recorded.scoreB}</span>
                      </Badge>
                    )}
                    {isUpNext && (
                      <Badge className="font-mono text-[10px] uppercase bg-accent text-accent-foreground">
                        Up Next
                      </Badge>
                    )}
                  </div>

                  {isAdmin && (
                    <Button
                      size="sm"
                      variant={recorded ? "outline" : "default"}
                      disabled={busyRowId === row.id}
                      onClick={() => handleScoreClick(row)}
                      className="h-9 px-3 gap-1.5 text-xs"
                    >
                      <Play className="size-3.5" aria-hidden="true" />
                      <span>
                        {busyRowId === row.id
                          ? "Loading..."
                          : recorded
                            ? "Score Rematch"
                            : "Add Score"}
                      </span>
                    </Button>
                  )}
                </div>

                {isUpNext ? (
                  <CourtTacticalBoard
                    side1={[row.t1_player1?.name ?? "?", row.t1_player2?.name ?? "?"]}
                    side2={[row.t2_player1?.name ?? "?", row.t2_player2?.name ?? "?"]}
                  />
                ) : (
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <span
                      className={`text-sm truncate ${
                        recorded?.team1Won ? "font-bold text-win" : "font-medium text-foreground"
                      }`}
                    >
                      {t1Names}
                    </span>
                    <span className="text-xs font-mono font-bold text-muted-foreground">VS</span>
                    <span
                      className={`text-sm truncate text-right ${
                        recorded && !recorded.team1Won
                          ? "font-bold text-win"
                          : "font-medium text-foreground"
                      }`}
                    >
                      {t2Names}
                    </span>
                  </div>
                )}

                {row.sitting_out && (
                  <p className="text-[11px] font-mono text-muted-foreground flex items-center gap-1 pt-1.5 border-t border-border/60">
                    <Armchair className="size-3.5" aria-hidden="true" />
                    <span>Sitting out: {row.sitting_out.name}</span>
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
