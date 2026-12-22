"use client";

import { useState } from "react";
import { Plus, Shield, Trash2, Check } from "lucide-react";
import type { Player, TeamWithMembers } from "@/lib/supabase/types";
import { createTeam, deleteTeam } from "@/app/actions/teams-pairs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { cn } from "@/lib/utils";

interface TeamsTabProps {
  sessionId: string;
  teams: TeamWithMembers[];
  allPlayers: Player[];
  isAdmin?: boolean;
  onChanged: () => void;
}

export function TeamsTab({
  sessionId,
  teams,
  allPlayers,
  isAdmin,
  onChanged,
}: TeamsTabProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const togglePlayer = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError("");
    const res = await createTeam(sessionId, name.trim(), selectedIds);
    if (res.error) {
      setError(res.error);
      setSaving(false);
    } else {
      setName("");
      setSelectedIds([]);
      setSaving(false);
      setOpen(false);
      onChanged();
    }
  };

  const handleDelete = async (teamId: string) => {
    const res = await deleteTeam(teamId, sessionId);
    if (!res.error) onChanged();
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
                  <span>Add Team</span>
                </Button>
              }
            />
            <DialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
              <DialogHeader>
                <DialogTitle className="font-heading">Create Session Team</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="team-name">Team Name</Label>
                  <Input
                    id="team-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Team Alpha"
                    required
                    className="h-10"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Members ({selectedIds.length} selected)</Label>
                  <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-1">
                    {allPlayers.map((p) => {
                      const active = selectedIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePlayer(p.id)}
                          aria-pressed={active}
                          className={cn(
                            "inline-flex items-center gap-1 px-2.5 py-1.5 min-h-9 text-xs border transition-colors",
                            active
                              ? "border-accent bg-accent text-accent-foreground font-semibold"
                              : "border-border bg-card text-foreground hover:border-ring"
                          )}
                          style={{ borderRadius: "var(--radius-sm)" }}
                        >
                          {active && <Check className="size-3" aria-hidden="true" />}
                          <span>{p.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {error && (
                  <p role="alert" className="text-xs font-mono text-destructive">
                    {error}
                  </p>
                )}
                <Button type="submit" disabled={!name.trim() || saving} className="h-10">
                  {saving ? "Creating..." : "Create Team"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {teams.map((team) => (
          <Card key={team.id}>
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base flex items-center gap-2">
                <Shield className="size-4 text-accent" aria-hidden="true" />
                <span>{team.name}</span>
              </CardTitle>
              {isAdmin && (
                <AlertDialog>
                  <AlertDialogTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete team ${team.name}`}
                        className="size-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    }
                  />
                  <AlertDialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="font-heading">
                        Delete Team &ldquo;{team.name}&rdquo;?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This removes the team grouping from this session. Matches remain intact.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleDelete(team.id)}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Delete Team
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {team.members.length > 0 ? (
                  team.members.map((m) => (
                    <Badge key={m.id} variant="secondary" className="text-xs">
                      {m.name}
                    </Badge>
                  ))
                ) : (
                  <p className="text-xs font-mono text-muted-foreground">No members assigned</p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}

        {teams.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="py-12 text-center flex flex-col items-center gap-2">
              <Shield className="size-7 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                No teams created for this session
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
