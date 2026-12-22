"use client";

import { useState } from "react";
import { Plus, Trash2, Users } from "lucide-react";
import type { PairWithPlayers, Player } from "@/lib/supabase/types";
import { createPair, deletePair } from "@/app/actions/teams-pairs";
import { getAvatarColor } from "@/lib/player-stats";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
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
import { formatPairName } from "./types";

interface PairsTabProps {
  sessionId: string;
  pairs: PairWithPlayers[];
  allPlayers: Player[];
  isAdmin?: boolean;
  onChanged: () => void;
}

export function PairsTab({
  sessionId,
  pairs,
  allPlayers,
  isAdmin,
  onChanged,
}: PairsTabProps) {
  const [open, setOpen] = useState(false);
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!p1) return;
    setSaving(true);
    setError("");
    const res = await createPair(sessionId, p1, p2 || null);
    if (res.error) {
      setError(res.error);
      setSaving(false);
    } else {
      setP1("");
      setP2("");
      setSaving(false);
      setOpen(false);
      onChanged();
    }
  };

  const handleDelete = async (pairId: string) => {
    setDeleteError("");
    const res = await deletePair(pairId, sessionId);
    if (res.error) {
      setDeleteError(res.error);
    } else {
      onChanged();
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {isAdmin && (
        <div className="flex justify-end">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger
              render={
                <Button className="gap-1.5 h-10">
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Add Pair</span>
                </Button>
              }
            />
            <DialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
              <DialogHeader>
                <DialogTitle className="font-heading">Add Session Pair</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="pair-p1">Player 1</Label>
                  <Select value={p1} onValueChange={(v) => setP1(v ?? "")}>
                    <SelectTrigger id="pair-p1">
                      <SelectValue placeholder="Select player 1" />
                    </SelectTrigger>
                    <SelectContent>
                      {allPlayers.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="pair-p2">Player 2 (leave empty for singles)</Label>
                  <Select value={p2} onValueChange={(v) => setP2(v ?? "")}>
                    <SelectTrigger id="pair-p2">
                      <SelectValue placeholder="None (Singles)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None (Singles)</SelectItem>
                      {allPlayers
                        .filter((p) => p.id !== p1)
                        .map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                {error && (
                  <p role="alert" className="text-xs font-mono text-destructive">
                    {error}
                  </p>
                )}
                <Button type="submit" disabled={!p1 || saving} className="h-10">
                  {saving ? "Adding..." : "Create Pair"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {deleteError && (
        <div
          role="alert"
          className="border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-mono text-destructive"
          style={{ borderRadius: "var(--radius)" }}
        >
          {deleteError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {pairs.map((pair) => (
          <Card key={pair.id}>
            <CardContent className="p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex items-center -space-x-1 shrink-0">
                  <div
                    className="size-8 flex items-center justify-center text-xs font-bold text-white border border-card"
                    style={{
                      backgroundColor: getAvatarColor(pair.player1.name),
                      borderRadius: "var(--radius-sm)",
                    }}
                    aria-hidden="true"
                  >
                    {pair.player1.name.charAt(0).toUpperCase()}
                  </div>
                  {pair.player2 && (
                    <div
                      className="size-8 flex items-center justify-center text-xs font-bold text-white border border-card"
                      style={{
                        backgroundColor: getAvatarColor(pair.player2.name),
                        borderRadius: "var(--radius-sm)",
                      }}
                      aria-hidden="true"
                    >
                      {pair.player2.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{formatPairName(pair)}</p>
                  <p className="text-[11px] font-mono text-muted-foreground uppercase">
                    {pair.player2 ? "Doubles" : "Singles"}
                  </p>
                </div>
              </div>

              {isAdmin && (
                <AlertDialog>
                  <AlertDialogTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete pair ${formatPairName(pair)}`}
                        className="size-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    }
                  />
                  <AlertDialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="font-heading">
                        Delete {formatPairName(pair)}?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        Pairs used in recorded matches cannot be deleted until those matches are removed.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleDelete(pair.id)}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Delete Pair
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </CardContent>
          </Card>
        ))}

        {pairs.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="py-12 text-center flex flex-col items-center gap-2">
              <Users className="size-7 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                No pairs in this session yet
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
