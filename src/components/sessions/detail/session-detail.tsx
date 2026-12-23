"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  CalendarDays,
  FileText,
  Pencil,
  Plus,
  Shield,
  Swords,
  Users,
} from "lucide-react";
import type { MatchWithDetails } from "@/lib/supabase/types";
import { updateSession } from "@/app/actions/sessions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MatchCard } from "./match-card";
import { MatchForm } from "./match-form";
import { PairsTab } from "./pairs-tab";
import { TeamsTab } from "./teams-tab";
import { ScheduleTab } from "./schedule-tab";
import { BroadcastCourtBlueprint } from "@/components/brand/badminton-artifacts";
import type { PrefillMatch, SessionDetailProps } from "./types";

export function SessionDetail({
  session,
  teams,
  pairs,
  matches,
  allPlayers,
  isAdmin,
  isSuperAdmin,
  schedule,
  initialHighlightedSetId = null,
}: SessionDetailProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("matches");
  const [highlightedSetId, setHighlightedSetId] = useState<string | null>(
    initialHighlightedSetId
  );
  const [editSessionOpen, setEditSessionOpen] = useState(false);
  const [editSessionError, setEditSessionError] = useState("");
  const [editSessionBusy, setEditSessionBusy] = useState(false);

  const [matchModalOpen, setMatchModalOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<MatchWithDetails | null>(null);
  const [prefill, setPrefill] = useState<PrefillMatch | null>(null);

  useEffect(() => {
    const timers: number[] = [];

    const scrollToSet = (setId: string) => {
      const attemptScroll = () => {
        const el = document.getElementById(`set-${setId}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      };
      requestAnimationFrame(attemptScroll);
      // Follow-up scroll after layout/router scroll restoration settles
      timers.push(window.setTimeout(attemptScroll, 200));
    };

    const syncTarget = () => {
      const params = new URLSearchParams(window.location.search);
      const querySet = params.get("set");
      const hash = window.location.hash;
      const hashSet = hash.startsWith("#set-")
        ? decodeURIComponent(hash.slice("#set-".length))
        : null;
      const resolvedId = querySet || hashSet || initialHighlightedSetId;

      if (!resolvedId) {
        setHighlightedSetId(null);
        return;
      }

      setActiveTab("matches");
      setHighlightedSetId(resolvedId);
      scrollToSet(resolvedId);
    };

    syncTarget();
    window.addEventListener("hashchange", syncTarget);
    return () => {
      window.removeEventListener("hashchange", syncTarget);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [initialHighlightedSetId]);

  const refresh = () => router.refresh();

  const openNewMatch = (initialPrefill: PrefillMatch | null = null) => {
    setEditingMatch(null);
    setPrefill(initialPrefill);
    setMatchModalOpen(true);
  };

  const openEditMatch = (match: MatchWithDetails) => {
    setPrefill(null);
    setEditingMatch(match);
    setMatchModalOpen(true);
  };

  const handleUpdateSession = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEditSessionBusy(true);
    setEditSessionError("");

    const formData = new FormData(e.currentTarget);
    const res = await updateSession(session.id, formData);
    if (res.error) {
      setEditSessionError(res.error);
      setEditSessionBusy(false);
    } else {
      setEditSessionBusy(false);
      setEditSessionOpen(false);
      refresh();
    }
  };

  const formattedDate = new Date(`${session.date}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const totalSets = matches.reduce((sum, m) => sum + (m.games?.length ?? 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/sessions"
          className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back to Sessions</span>
        </Link>
      </div>

      {/* Session Header with subtle BWF court blueprint */}
      <div
        className="relative overflow-hidden border border-border bg-card surface-card p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
        style={{ borderRadius: "var(--radius)" }}
      >
        <BroadcastCourtBlueprint
          showSpecs={false}
          opacity={0.065}
          className="absolute inset-0 size-full"
        />
        <div className="relative min-w-0 space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-heading font-bold tracking-tight">
              {session.name}
            </h1>
            {isAdmin && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Edit session details"
                onClick={() => setEditSessionOpen(true)}
                className="size-9 text-muted-foreground hover:text-foreground"
              >
                <Pencil className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>
          <p className="text-xs sm:text-sm font-mono text-muted-foreground flex items-center gap-1.5">
            <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{formattedDate}</span>
          </p>
          {session.notes && (
            <p className="text-sm text-muted-foreground flex items-center gap-1.5">
              <FileText className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{session.notes}</span>
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <Badge variant="secondary" className="font-mono text-xs tabular-nums">
            {matches.length} {matches.length === 1 ? "match" : "matches"} · {totalSets} sets
          </Badge>
          {isAdmin && (
            <Button onClick={() => openNewMatch(null)} className="h-10 px-4 gap-1.5">
              <Plus className="size-4" aria-hidden="true" />
              <span>Record Match</span>
            </Button>
          )}
        </div>
      </div>

      {/* Controlled Edit Session Dialog (no synthetic Escape hack) */}
      <Dialog open={editSessionOpen} onOpenChange={setEditSessionOpen}>
        <DialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
          <DialogHeader>
            <DialogTitle className="font-heading">Edit Session Details</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateSession} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-session-name">Session Name</Label>
              <Input
                id="edit-session-name"
                name="name"
                defaultValue={session.name}
                required
                className="h-10"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-session-date">Date</Label>
              <Input
                id="edit-session-date"
                name="date"
                type="date"
                defaultValue={session.date}
                required
                className="h-10 font-mono"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-session-notes">Notes</Label>
              <Input
                id="edit-session-notes"
                name="notes"
                defaultValue={session.notes ?? ""}
                placeholder="Optional session notes"
                className="h-10"
              />
            </div>
            {editSessionError && (
              <p role="alert" className="text-xs font-mono text-destructive">
                {editSessionError}
              </p>
            )}
            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditSessionOpen(false)}
                className="flex-1 h-10"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={editSessionBusy} className="flex-1 h-10">
                {editSessionBusy ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Controlled Courtside Match Scorecard Modal */}
      <Dialog
        open={matchModalOpen}
        onOpenChange={(open) => {
          setMatchModalOpen(open);
          if (!open) {
            setEditingMatch(null);
            setPrefill(null);
          }
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto border border-border bg-popover text-popover-foreground">
          <DialogHeader>
            <DialogTitle className="font-heading">
              {editingMatch ? "Edit Match" : "Record Match"}
            </DialogTitle>
          </DialogHeader>
          <MatchForm
            key={editingMatch?.id ?? `${prefill?.pair1Id ?? ""}-${prefill?.pair2Id ?? ""}`}
            sessionId={session.id}
            pairs={pairs}
            teams={teams}
            allPlayers={allPlayers}
            existingMatch={editingMatch}
            prefill={prefill}
            onSaved={() => {
              setMatchModalOpen(false);
              setEditingMatch(null);
              setPrefill(null);
              refresh();
            }}
            onCancel={() => {
              setMatchModalOpen(false);
              setEditingMatch(null);
              setPrefill(null);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-2 sm:inline-flex w-full sm:w-fit h-auto p-1 gap-1">
          <TabsTrigger value="matches" className="h-9 px-3 gap-1.5 text-xs sm:text-sm">
            <Swords className="size-3.5" aria-hidden="true" />
            <span>Matches</span>
            <Badge variant="secondary" className="font-mono text-[10px] h-4 px-1.5">
              {matches.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="schedule" className="h-9 px-3 gap-1.5 text-xs sm:text-sm">
            <CalendarClock className="size-3.5" aria-hidden="true" />
            <span>Schedule</span>
            {schedule.length > 0 && (
              <Badge variant="secondary" className="font-mono text-[10px] h-4 px-1.5">
                {schedule.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="pairs" className="h-9 px-3 gap-1.5 text-xs sm:text-sm">
            <Users className="size-3.5" aria-hidden="true" />
            <span>Pairs</span>
            <Badge variant="secondary" className="font-mono text-[10px] h-4 px-1.5">
              {pairs.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="teams" className="h-9 px-3 gap-1.5 text-xs sm:text-sm">
            <Shield className="size-3.5" aria-hidden="true" />
            <span>Teams</span>
            {teams.length > 0 && (
              <Badge variant="secondary" className="font-mono text-[10px] h-4 px-1.5">
                {teams.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="matches" className="mt-5">
          <div className="flex flex-col gap-3">
            {matches.length > 0 ? (
              matches.map((match, i) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  index={matches.length - i}
                  sessionId={session.id}
                  isAdmin={isAdmin}
                  isSuperAdmin={isSuperAdmin}
                  highlightedSetId={highlightedSetId}
                  onEdit={openEditMatch}
                  onDeleted={refresh}
                />
              ))
            ) : (
              <Card>
                <CardContent className="py-12 text-center flex flex-col items-center gap-3">
                  <Swords className="size-8 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                  <p className="text-sm font-medium text-foreground">No matches recorded yet</p>
                  {isAdmin && (
                    <Button onClick={() => openNewMatch(null)} className="h-10 gap-1.5">
                      <Plus className="size-4" aria-hidden="true" />
                      <span>Record First Match</span>
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="schedule" className="mt-5">
          <ScheduleTab
            sessionId={session.id}
            schedule={schedule}
            matches={matches}
            pairs={pairs}
            allPlayers={allPlayers}
            isAdmin={isAdmin}
            onScoreScheduledMatch={(pf) => {
              setActiveTab("matches");
              openNewMatch(pf);
            }}
            onChanged={refresh}
          />
        </TabsContent>

        <TabsContent value="pairs" className="mt-5">
          <PairsTab
            sessionId={session.id}
            pairs={pairs}
            allPlayers={allPlayers}
            isAdmin={isAdmin}
            onChanged={refresh}
          />
        </TabsContent>

        <TabsContent value="teams" className="mt-5">
          <TeamsTab
            sessionId={session.id}
            teams={teams}
            allPlayers={allPlayers}
            isAdmin={isAdmin}
            onChanged={refresh}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
