"use client";

import { useState } from "react";
import NextLink from "next/link";
import type { Player } from "@/lib/supabase/types";
import { createPlayer, updatePlayer, deletePlayer } from "@/app/actions/players";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Flame, Pencil, Plus, Search, Snowflake, Trash2, Users } from "lucide-react";
import { EloTrend } from "@/components/dashboard/elo-trend";
import { Sparkline } from "@/components/dashboard/sparkline";
import { EloBadge } from "@/components/ui/elo-badge";
import { PlayerLeftIcon } from "@/components/players/player-left-icon";
import { getAvatarColor } from "@/lib/player-stats";
import { cn } from "@/lib/utils";

interface EnrichedPlayer extends Player {
  winStreak: number;
  lossStreak: number;
  totalSets: number;
  setsWon: number;
  setsLost: number;
  winRate: number;
  sparkline: number[];
}

type FilterMode = "active" | "all" | "guests" | "departed";
type SortMode = "elo" | "winrate" | "name";

function PlayerForm({
  player,
  onClose,
}: {
  player?: Player;
  onClose: () => void;
}) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasLeft, setHasLeft] = useState(player?.has_left ?? false);
  const todayStr = new Date().toISOString().slice(0, 10);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const result = player
      ? await updatePlayer(player.id, formData)
      : await createPlayer(formData);

    if (result.error) {
      setError(result.error);
      setLoading(false);
    } else {
      onClose();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="player-name" className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Name
        </Label>
        <Input
          id="player-name"
          name="name"
          defaultValue={player?.name}
          placeholder="Enter player name"
          required
          className="h-10"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="player-nickname" className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Nickname
        </Label>
        <Input
          id="player-nickname"
          name="nickname"
          defaultValue={player?.nickname || ""}
          placeholder="e.g. The Smasher (optional)"
          className="h-10"
        />
      </div>

      <div className="flex items-center gap-2.5">
        <input
          type="checkbox"
          id="is_temporary"
          name="is_temporary"
          defaultChecked={player?.is_temporary}
          className="size-4 accent-accent border-border"
        />
        <Label htmlFor="is_temporary" className="text-xs text-muted-foreground cursor-pointer">
          Temporary / Guest player (excluded from main leaderboard)
        </Label>
      </div>

      <div className="flex flex-col gap-2 pt-3 border-t border-border">
        <div className="flex items-center gap-2.5">
          <input
            type="checkbox"
            id="has_left"
            name="has_left"
            checked={hasLeft}
            onChange={(e) => setHasLeft(e.target.checked)}
            className="size-4 accent-accent border-border"
          />
          <Label htmlFor="has_left" className="text-xs text-muted-foreground cursor-pointer">
            Player has left / departed group
          </Label>
        </div>
        {hasLeft && (
          <div className="flex flex-col gap-1.5 pl-6 mt-1">
            <Label htmlFor="left_at" className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Departure Date
            </Label>
            <Input
              type="date"
              id="left_at"
              name="left_at"
              defaultValue={player?.left_at || todayStr}
              required={hasLeft}
              className="h-9 max-w-xs font-mono text-sm"
            />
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

      <Button type="submit" disabled={loading} className="h-10 w-full">
        {loading ? "Saving..." : player ? "Update Player" : "Add Player"}
      </Button>
    </form>
  );
}

export function PlayerDirectory({
  players,
  isAdmin,
}: {
  players: EnrichedPlayer[];
  isAdmin?: boolean;
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const [editPlayer, setEditPlayer] = useState<Player | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<FilterMode>("active");
  const [sortMode, setSortMode] = useState<SortMode>("elo");

  const counts = {
    active: players.filter((p) => !p.has_left && !p.is_temporary).length,
    all: players.length,
    guests: players.filter((p) => p.is_temporary).length,
    departed: players.filter((p) => p.has_left).length,
  };

  const filteredPlayers = players
    .filter((p) => {
      if (filterMode === "active") return !p.has_left && !p.is_temporary;
      if (filterMode === "guests") return Boolean(p.is_temporary);
      if (filterMode === "departed") return Boolean(p.has_left);
      return true;
    })
    .filter((p) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.nickname?.toLowerCase().includes(q) ?? false)
      );
    })
    .sort((a, b) => {
      if (sortMode === "elo") return (b.elo_rating ?? 0) - (a.elo_rating ?? 0) || a.name.localeCompare(b.name);
      if (sortMode === "winrate") return b.winRate - a.winRate || b.totalSets - a.totalSets;
      return a.name.localeCompare(b.name);
    });

  const filterOptions: { id: FilterMode; label: string; count: number }[] = [
    { id: "active", label: "Active", count: counts.active },
    { id: "all", label: "All", count: counts.all },
    { id: "guests", label: "Guests", count: counts.guests },
    { id: "departed", label: "Departed", count: counts.departed },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Toolbar: Search, Filter Pills, Sort, Add Player */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" aria-hidden="true" />
            <Input
              type="text"
              aria-label="Search players"
              placeholder="Search players..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10 bg-card"
            />
          </div>

          <div className="flex items-center gap-2 justify-between sm:justify-end">
            <Select value={sortMode} onValueChange={(v) => setSortMode((v as SortMode) ?? "elo")}>
              <SelectTrigger
                aria-label="Sort players"
                className="h-10 w-40 bg-card font-mono text-xs uppercase"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="font-mono text-xs uppercase">
                <SelectItem value="elo">Sort: Elo Rating</SelectItem>
                <SelectItem value="winrate">Sort: Win Rate</SelectItem>
                <SelectItem value="name">Sort: Name (A–Z)</SelectItem>
              </SelectContent>
            </Select>

            {isAdmin && (
              <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogTrigger
                  render={
                    <Button className="h-10 px-4 gap-1.5">
                      <Plus className="size-4" aria-hidden="true" />
                      <span>Add Player</span>
                    </Button>
                  }
                />
                <DialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
                  <DialogHeader>
                    <DialogTitle className="font-heading uppercase tracking-wider text-lg">
                      Add New Player
                    </DialogTitle>
                  </DialogHeader>
                  <PlayerForm onClose={() => setCreateOpen(false)} />
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {/* Filter chips */}
        <div className="flex items-center gap-1.5 flex-wrap" role="tablist" aria-label="Filter players by status">
          {filterOptions.map((opt) => {
            const active = filterMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterMode(opt.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase tracking-wider border transition-[color,background-color,border-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  active
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground hover:border-ring"
                )}
                style={{ borderRadius: "var(--radius)" }}
              >
                <span>{opt.label}</span>
                <span className={cn("tabular-nums text-[10px]", active ? "opacity-90" : "opacity-75")}>
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editPlayer} onOpenChange={(open) => !open && setEditPlayer(null)}>
        <DialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
          <DialogHeader>
            <DialogTitle className="font-heading uppercase tracking-wider text-lg">
              Edit Player
            </DialogTitle>
          </DialogHeader>
          {editPlayer && (
            <PlayerForm player={editPlayer} onClose={() => setEditPlayer(null)} />
          )}
        </DialogContent>
      </Dialog>

      {/* Player Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredPlayers.map((player) => {
          const isOnFire = player.winStreak >= 3;
          const isCold = player.lossStreak >= 3 && player.totalSets > 0;
          const isElite = (player.elo_rating ?? 0) >= 700;
          const avatarColor = getAvatarColor(player.name);

          return (
            <div
              key={player.id}
              className={cn(
                "group relative flex flex-col justify-between border border-border bg-card surface-card p-5 gap-4",
                "hover:border-accent transition-[border-color,background-color] duration-150 overflow-hidden",
                isOnFire && "animate-glow-fire",
                isCold && "animate-glow-cold"
              )}
              style={{ borderRadius: "var(--radius)" }}
            >
              {isElite && !isOnFire && !isCold && (
                <span className="absolute left-0 inset-y-0 w-0.5 bg-accent" aria-hidden="true" />
              )}

              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="size-10 shrink-0 flex items-center justify-center font-heading font-bold text-lg text-white select-none"
                      style={{ backgroundColor: avatarColor, borderRadius: "var(--radius-sm)" }}
                      aria-hidden="true"
                    >
                      {player.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <NextLink
                          href={`/players/${player.id}`}
                          className="font-heading text-base font-bold tracking-tight text-foreground hover:text-accent transition-colors truncate"
                        >
                          {player.name}
                        </NextLink>
                        {player.has_left && (
                          <PlayerLeftIcon showText leftAt={player.left_at} size="sm" />
                        )}
                      </div>
                      {player.nickname && (
                        <p className="text-[11px] font-mono text-muted-foreground truncate mt-0.5">
                          &ldquo;{player.nickname}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0 flex flex-col items-end tabular-nums">
                    <span className="font-mono text-lg font-bold text-foreground leading-none">
                      {player.elo_rating ? Math.round(player.elo_rating) : "—"}
                    </span>
                    {player.elo_rating && <EloTrend elo={player.elo_rating} />}
                  </div>
                </div>

                {/* Single clean row of badges — no duplicate streak pills */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <EloBadge elo={player.elo_rating} size="xs" />

                  {isOnFire && (
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 border"
                      style={{
                        color: "var(--accent)",
                        borderColor: "color-mix(in oklch, var(--accent) 35%, transparent)",
                        backgroundColor: "color-mix(in oklch, var(--accent) 10%, transparent)",
                        borderRadius: "var(--radius-sm)",
                      }}
                    >
                      <Flame className="size-2.5" aria-hidden="true" />
                      <span>{player.winStreak}W Streak</span>
                    </span>
                  )}

                  {isCold && (
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 border"
                      style={{
                        color: "var(--cold-stripe)",
                        borderColor: "color-mix(in oklch, var(--cold-stripe) 35%, transparent)",
                        backgroundColor: "color-mix(in oklch, var(--cold-stripe) 10%, transparent)",
                        borderRadius: "var(--radius-sm)",
                      }}
                    >
                      <Snowflake className="size-2.5" aria-hidden="true" />
                      <span>{player.lossStreak}L Slump</span>
                    </span>
                  )}

                  {player.is_temporary && (
                    <span
                      className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 border"
                      style={{
                        color: "var(--color-temp)",
                        borderColor: "color-mix(in oklch, var(--color-temp) 35%, transparent)",
                        backgroundColor: "color-mix(in oklch, var(--color-temp) 10%, transparent)",
                        borderRadius: "var(--radius-sm)",
                      }}
                    >
                      Guest
                    </span>
                  )}
                </div>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-2 gap-4 border-y border-border/70 py-3 font-mono text-xs">
                <div className="flex flex-col">
                  <span className="text-[10px] text-muted-foreground uppercase tracking-widest">
                    Sets Record
                  </span>
                  <span className="text-foreground font-semibold mt-0.5 tabular-nums">
                    {player.totalSets} ({player.setsWon}W / {player.setsLost}L)
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] text-muted-foreground uppercase tracking-widest">
                    Win Rate
                  </span>
                  <span className="text-foreground font-semibold mt-0.5 tabular-nums">
                    {player.winRate.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Sparkline & Admin Controls */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
                    Trend
                  </span>
                  <Sparkline data={player.sparkline} label={`${player.name} Elo trend`} />
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditPlayer(player)}
                      aria-label={`Edit ${player.name}`}
                      className="h-9 px-2.5 gap-1 font-mono text-[11px] uppercase"
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger
                        render={
                          <Button
                            variant="destructive"
                            size="sm"
                            aria-label={`Delete ${player.name}`}
                            className="h-9 px-2.5"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </Button>
                        }
                      />
                      <AlertDialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="font-heading text-lg">
                            Delete {player.name}?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete this player and their associated records. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deletePlayer(player.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete Player
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {filteredPlayers.length === 0 && (
          <div
            className="col-span-full py-16 text-center border border-dashed border-border bg-card/50 flex flex-col items-center gap-3"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Users className="size-8 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
            <p className="text-muted-foreground font-mono text-xs uppercase tracking-wider">
              {searchQuery ? "No players match your search." : "No players in this view."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
