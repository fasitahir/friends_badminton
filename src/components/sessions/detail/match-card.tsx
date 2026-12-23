"use client";

import Link from "next/link";
import { Pencil, Shield, Trash2, Trophy, Users, User } from "lucide-react";
import type { MatchWithDetails } from "@/lib/supabase/types";
import { deleteMatch } from "@/app/actions/matches";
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
import { formatPairName } from "./types";

interface MatchCardProps {
  match: MatchWithDetails;
  index: number;
  sessionId: string;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  highlightedSetId?: string | null;
  onEdit: (match: MatchWithDetails) => void;
  onDeleted: () => void;
}

export function MatchCard({
  match,
  index,
  sessionId,
  isAdmin,
  isSuperAdmin,
  highlightedSetId,
  onEdit,
  onDeleted,
}: MatchCardProps) {
  const isSingles = match.match_type === "singles";
  const isRanked = match.is_ranked !== false;
  const games = [...(match.games ?? [])].sort((a, b) => a.game_number - b.game_number);

  const handleDelete = async () => {
    const res = await deleteMatch(match.id, sessionId);
    if (!res.error) onDeleted();
  };

  return (
    <Card>
      <CardContent className="p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="font-mono text-[11px] font-bold">
              Match #{index}
            </Badge>
            <Badge variant="secondary" className="font-mono text-[10px] uppercase gap-1">
              {isSingles ? (
                <User className="size-3" aria-hidden="true" />
              ) : (
                <Users className="size-3" aria-hidden="true" />
              )}
              <span>{isSingles ? "Singles" : "Doubles"}</span>
            </Badge>
            <Badge variant="secondary" className="font-mono text-[10px] uppercase">
              Bo{match.best_of}
            </Badge>
            {!isRanked && (
              <Badge variant="outline" className="font-mono text-[10px] uppercase text-muted-foreground">
                Casual
              </Badge>
            )}
            {match.team1 && match.team2 && (
              <span className="text-xs font-mono text-muted-foreground">
                {match.team1.name} vs {match.team2.name}
                {match.winning_team && (
                  <span className="ml-1.5 text-win font-semibold inline-flex items-center gap-0.5">
                    <Trophy className="size-3" aria-hidden="true" />
                    {match.winning_team.name}
                  </span>
                )}
              </span>
            )}
          </div>

          {isAdmin && (
            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Edit match ${index}`}
                onClick={() => onEdit(match)}
                className="size-9 text-muted-foreground hover:text-foreground"
              >
                <Pencil className="size-4" aria-hidden="true" />
              </Button>
              <AlertDialog>
                <AlertDialogTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete match ${index}`}
                      className="size-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  }
                />
                <AlertDialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="font-heading">Delete Match #{index}?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This removes all sets in this match and recalculates Elo ratings automatically.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Delete Match
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </div>

        {/* Sets */}
        <div className="flex flex-col gap-2">
          {games.length > 0 ? (
            games.map((g) => {
              const isHighlightedSet = highlightedSetId === g.id;
              const p1Won = g.winning_pair_id === g.pair1_id;
              const p2Won = g.winning_pair_id === g.pair2_id;
              const p1Delta = g.pair1_elo_change;
              const p2Delta = g.pair2_elo_change;
              const hi = Math.max(g.pair1_score, g.pair2_score);
              const lo = Math.min(g.pair1_score, g.pair2_score);
              const setTag =
                hi === 30 && lo === 29
                  ? { text: "Golden Pt", color: "var(--color-elo)" }
                  : hi > 21 && lo >= 20
                    ? { text: "Deuce", color: "var(--color-elo)" }
                    : hi >= 21 && hi - lo >= 10
                      ? { text: "Dominant", color: "var(--color-win)" }
                      : null;

              return (
                <div
                  key={g.id}
                  id={`set-${g.id}`}
                  className={`scroll-mt-24 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 p-2.5 sm:p-3 border transition-[border-color,background-color,box-shadow] duration-300 target:border-accent target:ring-2 target:ring-accent/35 ${
                    isHighlightedSet
                      ? "border-accent ring-2 ring-accent/35 bg-accent/10"
                      : "border-border bg-secondary/35"
                  }`}
                  style={{ borderRadius: "var(--radius-sm)" }}
                >
                  {/* Side 1 */}
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-xs sm:text-sm truncate ${
                          p1Won ? "font-bold text-foreground" : "text-muted-foreground"
                        }`}
                      >
                        {g.pair1?.player1 ? (
                          <Link
                            href={`/players/${g.pair1.player1.id}`}
                            className="hover:text-accent transition-colors"
                          >
                            {g.pair1.player1.name}
                          </Link>
                        ) : (
                          formatPairName(g.pair1)
                        )}
                        {g.pair1?.player2 && (
                          <>
                            {" & "}
                            <Link
                              href={`/players/${g.pair1.player2.id}`}
                              className="hover:text-accent transition-colors"
                            >
                              {g.pair1.player2.name}
                            </Link>
                          </>
                        )}
                      </span>
                      {p1Won && (
                        <Trophy className="size-3.5 text-win shrink-0" aria-label="Winner" />
                      )}
                    </div>
                    {isRanked && p1Delta != null && (
                      <span
                        className={`text-[10px] font-mono tabular-nums ${
                          p1Delta >= 0 ? "text-win" : "text-loss"
                        }`}
                      >
                        {p1Delta > 0 ? `+${p1Delta}` : p1Delta} Elo
                      </span>
                    )}
                  </div>

                  {/* Score Pill + BWF Set Tag */}
                  <div className="flex flex-col items-center shrink-0 gap-1">
                    <span className="text-[10px] font-mono uppercase text-muted-foreground leading-none">
                      Set {g.game_number}
                    </span>
                    <div
                      className="flex items-center gap-1.5 px-2.5 py-1 border border-border bg-card font-mono text-sm sm:text-base font-bold tabular-nums"
                      style={{ borderRadius: "var(--radius-sm)" }}
                    >
                      <span className={p1Won ? "text-win" : "text-foreground"}>
                        {g.pair1_score}
                      </span>
                      <span className="text-muted-foreground font-normal text-xs">–</span>
                      <span className={p2Won ? "text-win" : "text-foreground"}>
                        {g.pair2_score}
                      </span>
                    </div>
                    {setTag && (
                      <span
                        className="text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 border leading-none"
                        style={{
                          color: setTag.color,
                          borderColor: `color-mix(in oklch, ${setTag.color} 35%, transparent)`,
                          backgroundColor: `color-mix(in oklch, ${setTag.color} 10%, transparent)`,
                          borderRadius: "var(--radius-sm)",
                        }}
                      >
                        {setTag.text}
                      </span>
                    )}
                  </div>

                  {/* Side 2 */}
                  <div className="flex flex-col items-end min-w-0 text-right">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      {p2Won && (
                        <Trophy className="size-3.5 text-win shrink-0" aria-label="Winner" />
                      )}
                      <span
                        className={`text-xs sm:text-sm truncate ${
                          p2Won ? "font-bold text-foreground" : "text-muted-foreground"
                        }`}
                      >
                        {g.pair2?.player1 ? (
                          <Link
                            href={`/players/${g.pair2.player1.id}`}
                            className="hover:text-accent transition-colors"
                          >
                            {g.pair2.player1.name}
                          </Link>
                        ) : (
                          formatPairName(g.pair2)
                        )}
                        {g.pair2?.player2 && (
                          <>
                            {" & "}
                            <Link
                              href={`/players/${g.pair2.player2.id}`}
                              className="hover:text-accent transition-colors"
                            >
                              {g.pair2.player2.name}
                            </Link>
                          </>
                        )}
                      </span>
                    </div>
                    {isRanked && p2Delta != null && (
                      <span
                        className={`text-[10px] font-mono tabular-nums ${
                          p2Delta >= 0 ? "text-win" : "text-loss"
                        }`}
                      >
                        {p2Delta > 0 ? `+${p2Delta}` : p2Delta} Elo
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-xs font-mono text-muted-foreground py-2">No sets recorded</p>
          )}
        </div>

        {/* Superadmin audit trail */}
        {isSuperAdmin && (match.created_by_admin || match.updated_by_admin) && (
          <div className="flex items-center gap-3 pt-2 border-t border-border/60 text-[11px] font-mono text-muted-foreground flex-wrap">
            <Shield className="size-3 shrink-0" aria-hidden="true" />
            {match.created_by_admin && <span>Logged by {match.created_by_admin.username}</span>}
            {match.updated_by_admin && <span>Edited by {match.updated_by_admin.username}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
