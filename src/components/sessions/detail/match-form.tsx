"use client";

import { useState } from "react";
import { ArrowLeftRight, Minus, Plus, Trash2, User, Users } from "lucide-react";
import type {
  MatchWithDetails,
  PairWithPlayers,
  Player,
  TeamWithMembers,
} from "@/lib/supabase/types";
import { createMatch, updateMatch } from "@/app/actions/matches";
import { createPair } from "@/app/actions/teams-pairs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { NetTapeDivider } from "@/components/brand/badminton-artifacts";
import { formatPairName, type PrefillMatch } from "./types";

function describeBwfScore(s1: number, s2: number): {
  label: string;
  tone: "win" | "elo" | "muted" | "warn";
} | null {
  if (s1 === s2) return null;
  const hi = Math.max(s1, s2);
  const lo = Math.min(s1, s2);
  const diff = hi - lo;

  if (hi === 30 && lo === 29) {
    return { label: "Golden Point · 30–29", tone: "elo" };
  }
  if (hi > 21 && hi <= 30 && lo >= 20 && diff === 2) {
    return { label: `Deuce / Setting · ${hi}–${lo}`, tone: "elo" };
  }
  if (hi === 21 && lo <= 19) {
    return { label: diff >= 10 ? "Dominant 21-pt Win" : "BWF 21-pt Set", tone: "win" };
  }
  if (hi === 15 && lo <= 13) {
    return { label: "15-pt Short Set", tone: "muted" };
  }
  return { label: "Custom Score", tone: "warn" };
}

interface GameDraft {
  pair1_id: string;
  pair2_id: string;
  pair1_score: number;
  pair2_score: number;
}

interface MatchFormProps {
  sessionId: string;
  pairs: PairWithPlayers[];
  teams: TeamWithMembers[];
  allPlayers: Player[];
  existingMatch?: MatchWithDetails | null;
  prefill?: PrefillMatch | null;
  onSaved: () => void;
  onCancel: () => void;
}

/**
 * Modern Courtside Match Scorecard:
 *  - Quick-pick chips for existing session pairs (doubles or singles)
 *  - Inline 2-tap player chip builder to create a new pair on the fly
 *  - Thumb-friendly +/- 44px score steppers, 21-pt quick-fill, and side swap
 *  - Client-side validation blocking ties & self-play before submission
 */
export function MatchForm({
  sessionId,
  pairs: initialPairs,
  teams,
  allPlayers,
  existingMatch,
  prefill,
  onSaved,
  onCancel,
}: MatchFormProps) {
  const [localPairs, setLocalPairs] = useState<PairWithPlayers[]>(initialPairs);
  const [matchType, setMatchType] = useState<"doubles" | "singles">(
    existingMatch?.match_type ?? "doubles"
  );
  const [isRanked, setIsRanked] = useState<boolean>(existingMatch?.is_ranked ?? true);
  const [bestOf, setBestOf] = useState<number>(existingMatch?.best_of ?? 1);
  const [team1Id, setTeam1Id] = useState<string>(existingMatch?.team1_id ?? "");
  const [team2Id, setTeam2Id] = useState<string>(existingMatch?.team2_id ?? "");

  const [games, setGames] = useState<GameDraft[]>(() => {
    if (existingMatch && existingMatch.games.length > 0) {
      return [...existingMatch.games]
        .sort((a, b) => a.game_number - b.game_number)
        .map((g) => ({
          pair1_id: g.pair1_id,
          pair2_id: g.pair2_id,
          pair1_score: g.pair1_score,
          pair2_score: g.pair2_score,
        }));
    }
    return [
      {
        pair1_id: prefill?.pair1Id ?? "",
        pair2_id: prefill?.pair2Id ?? "",
        pair1_score: 21,
        pair2_score: 15,
      },
    ];
  });

  // Inline quick pair builder state
  const [quickTarget, setQuickTarget] = useState<{ gameIdx: number; side: 1 | 2 } | null>(null);
  const [quickSelected, setQuickSelected] = useState<string[]>([]);
  const [quickBusy, setQuickBusy] = useState(false);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const eligiblePairs = localPairs.filter((p) =>
    matchType === "singles" ? !p.player2_id : Boolean(p.player2_id)
  );

  const activePlayers = allPlayers.filter((p) => !p.has_left);

  const updateGame = (idx: number, patch: Partial<GameDraft>) => {
    setGames((prev) => prev.map((g, i) => (i === idx ? { ...g, ...patch } : g)));
  };

  const adjustScore = (idx: number, side: 1 | 2, delta: number) => {
    setGames((prev) =>
      prev.map((g, i) => {
        if (i !== idx) return g;
        if (side === 1) {
          return { ...g, pair1_score: Math.max(0, Math.min(99, g.pair1_score + delta)) };
        }
        return { ...g, pair2_score: Math.max(0, Math.min(99, g.pair2_score + delta)) };
      })
    );
  };

  const swapSides = (idx: number) => {
    setGames((prev) =>
      prev.map((g, i) =>
        i === idx
          ? {
              pair1_id: g.pair2_id,
              pair2_id: g.pair1_id,
              pair1_score: g.pair2_score,
              pair2_score: g.pair1_score,
            }
          : g
      )
    );
  };

  const addSet = () => {
    const last = games[games.length - 1];
    const nextCount = games.length + 1;
    setGames((prev) => [
      ...prev,
      {
        pair1_id: last?.pair1_id ?? "",
        pair2_id: last?.pair2_id ?? "",
        pair1_score: 21,
        pair2_score: 15,
      },
    ]);
    if (nextCount > bestOf) {
      const nextOdd = nextCount % 2 === 1 ? nextCount : nextCount + 1;
      setBestOf(Math.min(15, nextOdd));
    }
  };

  const removeSet = (idx: number) => {
    if (games.length <= 1) return;
    setGames((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleToggleQuickPlayer = async (playerId: string) => {
    if (!quickTarget || quickBusy) return;

    const needed = matchType === "singles" ? 1 : 2;
    let nextSelected: string[];
    if (quickSelected.includes(playerId)) {
      nextSelected = quickSelected.filter((id) => id !== playerId);
    } else {
      nextSelected = [...quickSelected, playerId].slice(0, needed);
    }
    setQuickSelected(nextSelected);

    if (nextSelected.length === needed) {
      setQuickBusy(true);
      setError("");
      const p1Id = nextSelected[0];
      const p2Id = needed === 2 ? nextSelected[1] : null;

      // Reuse if already present locally
      const sortedKey = p2Id ? [p1Id, p2Id].sort().join("|") : p1Id;
      const existing = localPairs.find((p) => {
        const k = p.player2_id ? [p.player1_id, p.player2_id].sort().join("|") : p.player1_id;
        return k === sortedKey;
      });

      if (existing) {
        updateGame(
          quickTarget.gameIdx,
          quickTarget.side === 1 ? { pair1_id: existing.id } : { pair2_id: existing.id }
        );
        setQuickTarget(null);
        setQuickSelected([]);
        setQuickBusy(false);
        return;
      }

      const res = await createPair(sessionId, p1Id, p2Id);
      if (res.error || !res.pairId) {
        setError(res.error ?? "Could not create pair.");
      } else {
        const p1Obj = allPlayers.find((p) => p.id === p1Id)!;
        const p2Obj = p2Id ? allPlayers.find((p) => p.id === p2Id) ?? null : null;
        const newPair: PairWithPlayers = {
          id: res.pairId,
          session_id: sessionId,
          player1_id: p1Obj.id,
          player2_id: p2Obj?.id ?? null,
          player1: p1Obj,
          player2: p2Obj,
          created_at: new Date().toISOString(),
        };
        setLocalPairs((prev) => [...prev, newPair]);
        updateGame(
          quickTarget.gameIdx,
          quickTarget.side === 1 ? { pair1_id: newPair.id } : { pair2_id: newPair.id }
        );
        setQuickTarget(null);
        setQuickSelected([]);
      }
      setQuickBusy(false);
    }
  };

  const handleMatchTypeChange = (nextType: "doubles" | "singles") => {
    if (nextType === matchType) return;
    setMatchType(nextType);
    setQuickTarget(null);
    setQuickSelected([]);
    setGames((prev) => prev.map((g) => ({ ...g, pair1_id: "", pair2_id: "" })));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    for (let i = 0; i < games.length; i++) {
      const g = games[i];
      if (!g.pair1_id || !g.pair2_id) {
        setError(`Set ${i + 1}: Choose both sides.`);
        return;
      }
      if (g.pair1_id === g.pair2_id) {
        setError(`Set ${i + 1}: Both sides cannot be the same.`);
        return;
      }
      if (g.pair1_score === g.pair2_score) {
        setError(`Set ${i + 1}: Scores cannot be tied (${g.pair1_score}–${g.pair2_score}).`);
        return;
      }
    }

    setSubmitting(true);
    const payload = {
      session_id: sessionId,
      match_type: matchType,
      is_ranked: isRanked,
      best_of: bestOf,
      team1_id: team1Id || null,
      team2_id: team2Id || null,
      winning_team_id: null,
      games: games.map((g, idx) => ({
        game_number: idx + 1,
        pair1_id: g.pair1_id,
        pair2_id: g.pair2_id,
        pair1_score: g.pair1_score,
        pair2_score: g.pair2_score,
        winning_pair_id: g.pair1_score > g.pair2_score ? g.pair1_id : g.pair2_id,
      })),
    };

    const result = existingMatch
      ? await updateMatch(existingMatch.id, payload)
      : await createMatch(payload);

    if (result.error) {
      setError(result.error);
      setSubmitting(false);
    } else {
      onSaved();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Match mode controls */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label className="text-[11px] font-mono uppercase text-muted-foreground">Format</Label>
          <div className="grid grid-cols-2 gap-1">
            {(["doubles", "singles"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleMatchTypeChange(t)}
                className={cn(
                  "h-10 px-2 border text-xs font-mono uppercase inline-flex items-center justify-center gap-1 transition-colors",
                  matchType === t
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
                style={{ borderRadius: "var(--radius)" }}
              >
                {t === "doubles" ? <Users className="size-3.5" /> : <User className="size-3.5" />}
                <span>{t}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-[11px] font-mono uppercase text-muted-foreground">Ranking</Label>
          <div className="grid grid-cols-2 gap-1">
            {[
              { val: true, label: "Ranked" },
              { val: false, label: "Casual" },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setIsRanked(opt.val)}
                className={cn(
                  "h-10 px-2 border text-xs font-mono uppercase transition-colors",
                  isRanked === opt.val
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
                style={{ borderRadius: "var(--radius)" }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5 col-span-2 sm:col-span-1">
          <Label htmlFor="match-best-of" className="text-[11px] font-mono uppercase text-muted-foreground">
            Best Of
          </Label>
          <Select value={String(bestOf)} onValueChange={(v) => setBestOf(Number(v) || 1)}>
            <SelectTrigger id="match-best-of" className="h-10 font-mono">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="font-mono">
              {[1, 3, 5, 7, 9].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  Best of {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Optional session team attribution */}
      {teams.length >= 2 && (
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="flex flex-col gap-1">
            <Label htmlFor="match-team1" className="text-[11px] font-mono uppercase text-muted-foreground">
              Team 1 (optional)
            </Label>
            <Select value={team1Id} onValueChange={(v) => setTeam1Id(v ?? "")}>
              <SelectTrigger id="match-team1" className="h-9">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">None</SelectItem>
                {teams.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="match-team2" className="text-[11px] font-mono uppercase text-muted-foreground">
              Team 2 (optional)
            </Label>
            <Select value={team2Id} onValueChange={(v) => setTeam2Id(v ?? "")}>
              <SelectTrigger id="match-team2" className="h-9">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">None</SelectItem>
                {teams
                  .filter((t) => t.id !== team1Id)
                  .map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Sets */}
      <div className="flex flex-col gap-4">
        {games.map((game, idx) => {
          const isTied = game.pair1_score === game.pair2_score;
          const bwfStatus = describeBwfScore(game.pair1_score, game.pair2_score);
          const inSetting = game.pair1_score >= 20 || game.pair2_score >= 20;

          return (
            <div
              key={idx}
              className="border border-border bg-secondary/30 p-3.5 flex flex-col gap-2.5"
              style={{ borderRadius: "var(--radius)" }}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                    Set {idx + 1}
                  </span>
                  {bwfStatus && (
                    <span
                      className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 border"
                      style={{
                        borderRadius: "var(--radius-sm)",
                        color:
                          bwfStatus.tone === "win"
                            ? "var(--color-win)"
                            : bwfStatus.tone === "elo"
                              ? "var(--color-elo)"
                              : bwfStatus.tone === "warn"
                                ? "var(--color-temp)"
                                : "var(--muted-foreground)",
                        borderColor: "var(--border)",
                        backgroundColor: "var(--card)",
                      }}
                    >
                      {bwfStatus.label}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => swapSides(idx)}
                    aria-label={`Swap court ends for set ${idx + 1}`}
                    className="h-8 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeftRight className="size-3.5" aria-hidden="true" />
                    <span>Swap Ends</span>
                  </Button>
                  {games.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeSet(idx)}
                      aria-label={`Remove set ${idx + 1}`}
                      className="size-8 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Left Court (Side 1) & Right Court (Side 2) separated by woven NetTapeDivider */}
              {([1, 2] as const).map((side) => {
                const selectedPairId = side === 1 ? game.pair1_id : game.pair2_id;
                const otherPairId = side === 1 ? game.pair2_id : game.pair1_id;
                const score = side === 1 ? game.pair1_score : game.pair2_score;
                const isBuildingHere =
                  quickTarget?.gameIdx === idx && quickTarget?.side === side;

                return (
                  <div key={side} className="flex flex-col gap-2">
                    {side === 2 && <NetTapeDivider label="NET · 1.55M" />}
                    <div
                      className="border border-border bg-card p-3 flex flex-col gap-2.5"
                      style={{ borderRadius: "var(--radius-sm)" }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                          {side === 1 ? "Left Court · Side 1" : "Right Court · Side 2"}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (isBuildingHere) {
                              setQuickTarget(null);
                              setQuickSelected([]);
                            } else {
                              setQuickTarget({ gameIdx: idx, side });
                              setQuickSelected([]);
                            }
                          }}
                          className="text-[11px] font-mono uppercase text-accent hover:underline"
                        >
                          {isBuildingHere
                            ? "Cancel"
                            : `+ Quick ${matchType === "singles" ? "Player" : "Pair"}`}
                        </button>
                      </div>

                      {/* Quick pair chips */}
                      {eligiblePairs.length > 0 && !isBuildingHere && (
                        <div className="flex flex-wrap gap-1.5">
                          {eligiblePairs.map((pair) => {
                            const active = selectedPairId === pair.id;
                            const disabled = otherPairId === pair.id;
                            return (
                              <button
                                key={pair.id}
                                type="button"
                                disabled={disabled}
                                onClick={() =>
                                  updateGame(
                                    idx,
                                    side === 1 ? { pair1_id: pair.id } : { pair2_id: pair.id }
                                  )
                                }
                                className={cn(
                                  "px-2.5 py-1.5 min-h-9 text-xs border transition-colors",
                                  active
                                    ? "border-accent bg-accent text-accent-foreground font-semibold"
                                    : "border-border bg-secondary/40 text-foreground hover:border-ring",
                                  disabled && "opacity-35 cursor-not-allowed"
                                )}
                                style={{ borderRadius: "var(--radius-sm)" }}
                              >
                                {formatPairName(pair)}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Inline 2-tap player chip builder */}
                      {(isBuildingHere || eligiblePairs.length === 0) && (
                        <div className="flex flex-col gap-2 pt-1">
                          <p className="text-[11px] font-mono text-muted-foreground">
                            Tap {matchType === "singles" ? "1 player" : "2 players"} to assign Side {side}:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {activePlayers.map((p) => {
                              const picked = isBuildingHere && quickSelected.includes(p.id);
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  disabled={quickBusy}
                                  onClick={() => {
                                    if (!isBuildingHere) {
                                      setQuickTarget({ gameIdx: idx, side });
                                      setQuickSelected([]);
                                    }
                                    void handleToggleQuickPlayer(p.id);
                                  }}
                                  className={cn(
                                    "px-2.5 py-1.5 min-h-9 text-xs border transition-colors",
                                    picked
                                      ? "border-accent bg-accent text-accent-foreground font-semibold"
                                      : "border-border bg-background hover:border-accent"
                                  )}
                                  style={{ borderRadius: "var(--radius-sm)" }}
                                >
                                  {p.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Thumb-friendly score stepper + BWF 21/30 quick presets */}
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
                        <span className="text-xs font-mono text-muted-foreground truncate">
                          {selectedPairId
                            ? formatPairName(localPairs.find((p) => p.id === selectedPairId))
                            : "Unassigned"}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              updateGame(idx, side === 1 ? { pair1_score: 21 } : { pair2_score: 21 })
                            }
                            className="h-10 px-2.5 font-mono text-xs"
                            title="BWF game point (21)"
                          >
                            21
                          </Button>
                          {inSetting && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                updateGame(idx, side === 1 ? { pair1_score: 30 } : { pair2_score: 30 })
                              }
                              className="h-10 px-2 font-mono text-xs"
                              title="BWF Golden Point cap (30)"
                            >
                              30
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`Decrease Side ${side} score`}
                            onClick={() => adjustScore(idx, side, -1)}
                            className="size-10"
                          >
                            <Minus className="size-4" />
                          </Button>
                          <Input
                            type="number"
                            min={0}
                            max={99}
                            aria-label={`Side ${side} score for set ${idx + 1}`}
                            value={score}
                            onChange={(e) => {
                              const val = Math.max(0, Math.min(99, parseInt(e.target.value, 10) || 0));
                              updateGame(
                                idx,
                                side === 1 ? { pair1_score: val } : { pair2_score: val }
                              );
                            }}
                            className="w-14 h-10 text-center font-mono text-base font-bold tabular-nums px-1"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`Increase Side ${side} score`}
                            onClick={() => adjustScore(idx, side, 1)}
                            className="size-10"
                          >
                            <Plus className="size-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {isTied && (
                <p className="text-[11px] font-mono text-destructive">
                  Scores are tied ({game.pair1_score}–{game.pair2_score}) — badminton sets require a winner (win by 2 in setting, capped at 30).
                </p>
              )}
            </div>
          );
        })}

        <Button
          type="button"
          variant="outline"
          onClick={addSet}
          className="h-10 gap-1.5 border-dashed"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Add Another Set</span>
        </Button>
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

      <div className="flex items-center gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1 h-11">
          Cancel
        </Button>
        <Button type="submit" disabled={submitting} className="flex-1 h-11">
          {submitting
            ? "Saving..."
            : existingMatch
              ? "Save Changes"
              : "Record Match"}
        </Button>
      </div>
    </form>
  );
}
