"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Armchair,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  Save,
  Scale,
  Shuffle,
  Target,
  Zap,
} from "lucide-react";
import { generateSessionSchedule, type ScheduleSummary, type ScheduledMatch } from "@/lib/scheduler";
import { saveSessionSchedule } from "@/app/actions/schedule";
import type { Player, Session } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EloBadge } from "@/components/ui/elo-badge";
import { PlayerLeftIcon } from "@/components/players/player-left-icon";
import { cn } from "@/lib/utils";

interface SchedulerClientProps {
  allPlayers: Player[];
  sessions: Session[];
}

function StepIndicator({ current }: { current: number }) {
  const steps = [
    { n: 1, label: "Select Players" },
    { n: 2, label: "Review Schedule" },
    { n: 3, label: "Apply to Session" },
  ];

  return (
    <div className="flex items-center gap-0 mb-6">
      {steps.map((s, i) => (
        <div key={s.n} className="flex items-center flex-1 last:flex-none">
          <div className="flex flex-col items-center gap-1.5">
            <div
              className={cn(
                "size-8 flex items-center justify-center text-xs font-mono font-bold border transition-colors duration-150",
                current === s.n
                  ? "bg-accent text-accent-foreground border-accent"
                  : current > s.n
                    ? "bg-accent/15 text-accent border-accent/50"
                    : "bg-card text-muted-foreground border-border"
              )}
              style={{ borderRadius: "var(--radius)" }}
            >
              {current > s.n ? <Check className="size-4" strokeWidth={2.5} /> : s.n}
            </div>
            <span
              className={cn(
                "text-[11px] font-mono uppercase tracking-wider whitespace-nowrap hidden sm:block",
                current === s.n ? "text-foreground font-semibold" : "text-muted-foreground"
              )}
            >
              {s.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div
              className={cn(
                "h-px flex-1 mx-2 transition-colors duration-200",
                current > s.n ? "bg-accent" : "bg-border"
              )}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function PlayerCard({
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
        "relative flex flex-col gap-1.5 p-3 min-h-16 border text-left transition-[color,background-color,border-color] duration-150 w-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        selected
          ? "border-accent bg-accent/10"
          : "border-border bg-card hover:border-ring hover:bg-muted/40",
        player.has_left && "opacity-65"
      )}
      style={{ borderRadius: "var(--radius)" }}
    >
      {selected && (
        <span
          className="absolute top-2 right-2 size-4 bg-accent flex items-center justify-center text-accent-foreground"
          style={{ borderRadius: "var(--radius-sm)" }}
          aria-hidden="true"
        >
          <Check className="size-3" strokeWidth={2.5} />
        </span>
      )}
      <div className="flex items-center gap-1.5 pr-5">
        <span className="font-semibold text-sm truncate text-foreground">{player.name}</span>
        {player.has_left && <PlayerLeftIcon leftAt={player.left_at} size="sm" />}
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        <EloBadge elo={player.elo_rating ?? 600} size="xs" showValue />
        {player.is_temporary && (
          <span
            className="text-[10px] font-mono uppercase"
            style={{ color: "var(--color-temp)" }}
          >
            Guest
          </span>
        )}
      </div>
    </button>
  );
}

function MatchCard({ match }: { match: ScheduledMatch }) {
  const eloDiff = Math.abs(match.pair1.combinedElo - match.pair2.combinedElo);
  const fairness = eloDiff < 100 ? "Very Fair" : eloDiff < 200 ? "Fair" : "Slight Mismatch";
  const fairnessColor =
    eloDiff < 100 ? "var(--color-win)" : eloDiff < 200 ? "var(--color-elo)" : "var(--color-temp)";

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Badge variant="outline" className="text-[11px] font-mono font-bold tabular-nums">
            #{match.matchNumber}
          </Badge>
          <span
            className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider ml-auto"
            style={{ color: fairnessColor }}
          >
            <Scale className="size-3.5" aria-hidden="true" />
            <span>{fairness}</span>
          </span>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono font-bold uppercase text-accent">
                Pair {match.pair1.label}
              </span>
              <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
                {match.pair1.combinedElo} Elo
              </span>
            </div>
            {[match.pair1.player1, match.pair1.player2].map((p) => (
              <span key={p.id} className="text-sm font-medium truncate">
                {p.name}
              </span>
            ))}
          </div>

          <span className="text-xs font-mono font-bold text-muted-foreground">VS</span>

          <div className="flex flex-col gap-1 text-right min-w-0">
            <div className="flex items-center gap-1.5 justify-end">
              <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
                {match.pair2.combinedElo} Elo
              </span>
              <span className="text-xs font-mono font-bold uppercase text-accent">
                Pair {match.pair2.label}
              </span>
            </div>
            {[match.pair2.player1, match.pair2.player2].map((p) => (
              <span key={p.id} className="text-sm font-medium truncate">
                {p.name}
              </span>
            ))}
          </div>
        </div>

        {match.sittingOut && (
          <div className="mt-3 pt-2 border-t border-border/60 flex items-center justify-center gap-1.5 text-xs font-mono text-muted-foreground">
            <Armchair className="size-3.5" aria-hidden="true" />
            <span>
              Sitting out: <strong className="text-foreground">{match.sittingOut.name}</strong>
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function SchedulerClient({ allPlayers, sessions }: SchedulerClientProps) {
  const [step, setStep] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [schedule, setSchedule] = useState<ScheduleSummary | null>(null);
  const [targetSessionId, setTargetSessionId] = useState<string>(sessions[0]?.id ?? "");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveResult, setSaveResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const togglePlayer = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectedPlayers = allPlayers.filter((p) => selectedIds.has(p.id));
  const pairCount = Math.floor(selectedPlayers.length / 2);
  const isOdd = selectedPlayers.length % 2 !== 0;

  const generate = () => {
    if (selectedPlayers.length < 4) return;
    try {
      setSchedule(generateSessionSchedule(selectedPlayers));
      setErrorMsg(null);
      setStep(2);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to generate schedule.");
    }
  };

  const regenerate = () => {
    if (selectedPlayers.length < 4) return;
    try {
      setSchedule(generateSessionSchedule(selectedPlayers));
      setErrorMsg(null);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to regenerate schedule.");
    }
  };

  const handleSave = () => {
    if (!schedule || !targetSessionId) return;
    setSaveResult(null);

    startTransition(async () => {
      const matches = schedule.matches.map((m) => ({
        match_order: m.matchNumber,
        t1_player1_id: m.pair1.player1.id,
        t1_player2_id: m.pair1.player2.id,
        t2_player1_id: m.pair2.player1.id,
        t2_player2_id: m.pair2.player2.id,
        sitting_out_player_id: m.sittingOut?.id ?? null,
      }));

      const result = await saveSessionSchedule(targetSessionId, matches);
      if (result.error) {
        setSaveResult({ ok: false, msg: result.error });
      } else {
        setSaveResult({
          ok: true,
          msg: `${matches.length} matches saved. Open the session's Schedule tab to score live.`,
        });
        setStep(3);
      }
    });
  };

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-6 pb-8">
      <div className="flex flex-col">
        <h1 className="text-3xl sm:text-4xl font-heading tracking-tight uppercase mb-1">
          Session Scheduler
        </h1>
        <div className="flex items-center gap-4">
          <p className="text-muted-foreground font-mono text-xs tracking-widest uppercase">
            Generate fair, Elo-balanced match rotations
          </p>
          <div className="flex-1 h-px bg-border hidden sm:block" />
        </div>
      </div>

      <StepIndicator current={step} />

      {errorMsg && (
        <div
          role="alert"
          className="border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-mono text-destructive"
          style={{ borderRadius: "var(--radius)" }}
        >
          {errorMsg}
        </div>
      )}

      {/* STEP 1 */}
      {step === 1 && (
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between flex-wrap gap-2">
                <span>Who&apos;s playing today?</span>
                <div className="flex items-center gap-2">
                  {selectedPlayers.length > 0 && (
                    <Badge variant="secondary" className="font-mono text-xs">
                      {selectedPlayers.length} selected → {pairCount} pair
                      {pairCount !== 1 ? "s" : ""}
                      {isOdd && " + 1 rotating"}
                    </Badge>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setSelectedIds(
                        new Set(allPlayers.filter((p) => !p.has_left).map((p) => p.id))
                      )
                    }
                  >
                    Active
                  </Button>
                  {selectedPlayers.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedIds(new Set())}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {allPlayers.map((p) => (
                  <PlayerCard
                    key={p.id}
                    player={p}
                    selected={selectedIds.has(p.id)}
                    onToggle={() => togglePlayer(p.id)}
                  />
                ))}
              </div>
            </CardContent>
          </Card>

          {selectedPlayers.length >= 4 && (
            <div
              className="flex flex-wrap items-center gap-4 px-4 py-3 border border-border bg-secondary text-xs font-mono"
              style={{ borderRadius: "var(--radius)" }}
            >
              <span>
                Players: <strong>{selectedPlayers.length}</strong>
              </span>
              <span>
                Pairs: <strong>{pairCount}</strong>
              </span>
              <span>
                Matches: <strong>{(pairCount * (pairCount - 1)) / 2}</strong>
              </span>
              {isOdd && (
                <span
                  className="inline-flex items-center gap-1 ml-auto"
                  style={{ color: "var(--color-temp)" }}
                >
                  <AlertTriangle className="size-3.5" aria-hidden="true" />
                  <span>1 player rotates out each round</span>
                </span>
              )}
            </div>
          )}

          <Button
            size="lg"
            disabled={selectedPlayers.length < 4}
            onClick={generate}
            className="w-full h-11 gap-2"
          >
            <Zap className="size-4" aria-hidden="true" />
            <span>
              {selectedPlayers.length < 4
                ? `Select at least ${4 - selectedPlayers.length} more player${4 - selectedPlayers.length !== 1 ? "s" : ""}`
                : "Generate Schedule"}
            </span>
          </Button>
        </div>
      )}

      {/* STEP 2 */}
      {step === 2 && schedule && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="size-4 text-accent" aria-hidden="true" />
                <span>Generated Pairs</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {schedule.pairs.map((pair) => (
                  <div
                    key={`${pair.player1.id}-${pair.player2.id}`}
                    className="flex items-center gap-3 p-3 border border-border bg-secondary/40"
                    style={{ borderRadius: "var(--radius-sm)" }}
                  >
                    <span className="font-mono font-bold text-accent w-6 text-center">
                      {pair.label}
                    </span>
                    <div className="flex flex-col gap-1 flex-1 min-w-0">
                      {[pair.player1, pair.player2].map((p) => (
                        <div key={p.id} className="flex items-center gap-1.5">
                          <span className="text-xs font-medium truncate">{p.name}</span>
                          <EloBadge elo={p.elo_rating ?? 600} size="xs" showValue />
                        </div>
                      ))}
                    </div>
                    <div className="text-right shrink-0 font-mono">
                      <div className="text-[10px] uppercase text-muted-foreground">Combined</div>
                      <div className="text-xs font-bold tabular-nums">{pair.combinedElo}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-3 gap-3">
            <Card>
              <CardContent className="py-4 px-4 text-center">
                <div className="text-2xl font-mono font-bold tabular-nums">
                  {schedule.matches.length}
                </div>
                <div className="text-[11px] font-mono uppercase text-muted-foreground mt-1">
                  Matches
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4 px-4 text-center flex flex-col items-center">
                {schedule.isBalanced ? (
                  <CheckCircle2 className="size-6 text-win" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="size-6" style={{ color: "var(--color-temp)" }} aria-hidden="true" />
                )}
                <div className="text-[11px] font-mono uppercase text-muted-foreground mt-1.5">
                  {schedule.isBalanced ? "Balanced" : "Slight Skew"}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4 px-4 text-center">
                <div className="text-2xl font-mono font-bold tabular-nums">
                  {schedule.averageEloDiff}
                </div>
                <div className="text-[11px] font-mono uppercase text-muted-foreground mt-1">
                  Avg Elo Diff
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="size-4 text-muted-foreground" aria-hidden="true" />
                <span>Matches per Player</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {schedule.playerMatchCounts.map(({ player, count }) => (
                  <div
                    key={player.id}
                    className="flex items-center justify-between gap-2 p-2.5 bg-secondary/40 border border-border"
                    style={{ borderRadius: "var(--radius-sm)" }}
                  >
                    <span className="text-xs font-medium truncate">{player.name}</span>
                    <Badge variant="secondary" className="text-xs font-mono font-bold shrink-0">
                      {count}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div>
            <h2 className="text-xs font-mono font-semibold mb-3 text-muted-foreground uppercase tracking-[0.2em]">
              Match Schedule
            </h2>
            <div className="flex flex-col gap-2.5">
              {schedule.matches.map((m) => (
                <MatchCard key={m.matchNumber} match={m} />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => setStep(1)} className="flex-1 h-10 gap-1.5">
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Back</span>
            </Button>
            <Button variant="secondary" onClick={regenerate} className="flex-1 h-10 gap-1.5">
              <Shuffle className="size-4" aria-hidden="true" />
              <span>Reshuffle</span>
            </Button>
            <Button onClick={() => setStep(3)} className="flex-1 h-10 gap-1.5">
              <span>Apply to Session</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3 */}
      {step === 3 && (
        <div className="flex flex-col gap-6">
          {saveResult?.ok ? (
            <Card>
              <CardContent className="py-10 text-center flex flex-col items-center gap-3">
                <CheckCircle2 className="size-10 text-win" aria-hidden="true" />
                <p className="text-base font-heading font-semibold text-foreground">
                  Schedule Saved
                </p>
                <p className="text-sm text-muted-foreground max-w-md">{saveResult.msg}</p>
                <div className="flex flex-wrap gap-3 justify-center mt-4">
                  {targetSessionId && (
                    <Link
                      href={`/sessions/${targetSessionId}`}
                      className="inline-flex items-center gap-1.5 h-10 px-4 text-sm font-medium bg-accent text-accent-foreground hover:bg-accent/90 transition-colors"
                      style={{ borderRadius: "var(--radius)" }}
                    >
                      <span>Open Session</span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  )}
                  <Button
                    variant="outline"
                    className="h-10"
                    onClick={() => {
                      setStep(1);
                      setSelectedIds(new Set());
                      setSchedule(null);
                      setSaveResult(null);
                    }}
                  >
                    Start Fresh
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <CalendarDays className="size-4 text-accent" aria-hidden="true" />
                    <span>Save Schedule to Session</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <p className="text-sm text-muted-foreground">
                    Choose a session to attach this schedule to. It will appear in the session&apos;s{" "}
                    <strong className="text-foreground">Schedule</strong> tab.
                  </p>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="target-session-select">Target Session</Label>
                    <Select
                      value={targetSessionId}
                      onValueChange={(v) => setTargetSessionId(v ?? "")}
                    >
                      <SelectTrigger id="target-session-select">
                        <SelectValue placeholder="Select a session..." />
                      </SelectTrigger>
                      <SelectContent>
                        {sessions.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name} —{" "}
                            {new Date(`${s.date}T12:00:00`).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {saveResult && !saveResult.ok && (
                    <p role="alert" className="text-xs font-mono text-destructive">
                      {saveResult.msg}
                    </p>
                  )}

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={() => setStep(2)}
                      className="flex-1 h-10 gap-1.5"
                    >
                      <ArrowLeft className="size-4" aria-hidden="true" />
                      <span>Back</span>
                    </Button>
                    <Button
                      className="flex-1 h-10 gap-1.5"
                      disabled={!targetSessionId || isPending}
                      onClick={handleSave}
                    >
                      <Save className="size-4" aria-hidden="true" />
                      <span>{isPending ? "Saving..." : "Save Schedule"}</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {schedule && (
                <div
                  className="px-4 py-3 border border-border bg-secondary text-xs font-mono text-muted-foreground"
                  style={{ borderRadius: "var(--radius)" }}
                >
                  <strong className="text-foreground">{schedule.matches.length} matches</strong> ·{" "}
                  <strong className="text-foreground">{schedule.pairs.length} pairs</strong> · avg
                  Elo diff <strong className="text-foreground">{schedule.averageEloDiff}</strong>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
