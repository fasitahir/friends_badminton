"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  ChevronRight,
  FileText,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import type { Session } from "@/lib/supabase/types";
import { createSession, deleteSession } from "@/app/actions/sessions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type SessionWithCount = Session & { matchCount: number };

function SessionForm({ onClose }: { onClose: () => void }) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const result = await createSession(formData);

    if (result.error) {
      setError(result.error);
      setLoading(false);
    } else {
      onClose();
      if (result.sessionId) {
        router.push(`/sessions/${result.sessionId}`);
      }
    }
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="session-name">Session Name</Label>
        <Input
          id="session-name"
          name="name"
          placeholder="e.g. Saturday Night Session"
          required
          className="h-10"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="session-date">Date</Label>
        <Input
          id="session-date"
          name="date"
          type="date"
          defaultValue={today}
          required
          className="h-10 font-mono"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="session-notes">Notes (optional)</Label>
        <Input
          id="session-notes"
          name="notes"
          placeholder="Court number, guests, or notes"
          className="h-10"
        />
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
      <Button type="submit" disabled={loading} className="h-10">
        {loading ? "Creating..." : "Create Session"}
      </Button>
    </form>
  );
}

export function SessionList({
  sessions,
  isAdmin,
}: {
  sessions: SessionWithCount[];
  isAdmin?: boolean;
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState<string>("all");

  const years = Array.from(
    new Set(sessions.map((s) => s.date.slice(0, 4)).filter(Boolean))
  ).sort((a, b) => b.localeCompare(a));

  const filtered = sessions.filter((s) => {
    if (yearFilter !== "all" && !s.date.startsWith(yearFilter)) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      (s.notes?.toLowerCase().includes(q) ?? false) ||
      s.date.includes(q)
    );
  });

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="text"
              aria-label="Search sessions"
              placeholder="Search sessions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 bg-card"
            />
          </div>

          {years.length > 1 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setYearFilter("all")}
                className={cn(
                  "px-3 py-1.5 h-10 text-xs font-mono uppercase border transition-colors",
                  yearFilter === "all"
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
                style={{ borderRadius: "var(--radius)" }}
              >
                All
              </button>
              {years.map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => setYearFilter(y)}
                  className={cn(
                    "px-3 py-1.5 h-10 text-xs font-mono uppercase border transition-colors",
                    yearFilter === y
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                  style={{ borderRadius: "var(--radius)" }}
                >
                  {y}
                </button>
              ))}
            </div>
          )}
        </div>

        {isAdmin && (
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger
              render={
                <Button className="gap-1.5 h-10 px-4">
                  <Plus className="size-4" aria-hidden="true" />
                  <span>New Session</span>
                </Button>
              }
            />
            <DialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 font-heading">
                  <CalendarDays className="size-4 text-accent" aria-hidden="true" />
                  <span>Create New Session</span>
                </DialogTitle>
              </DialogHeader>
              <SessionForm onClose={() => setCreateOpen(false)} />
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Session rows — valid HTML (Link and Delete button are siblings, never nested) */}
      <div className="flex flex-col gap-3">
        {filtered.map((session) => {
          const parsedDate = new Date(`${session.date}T12:00:00`);
          const monthShort = parsedDate.toLocaleDateString("en-US", { month: "short" });
          const dayNum = parsedDate.toLocaleDateString("en-US", { day: "2-digit" });

          return (
            <div
              key={session.id}
              className="group relative flex items-center gap-3 border border-border bg-card surface-card hover:border-accent transition-[border-color,background-color] duration-150 pr-3"
              style={{ borderRadius: "var(--radius)" }}
            >
              <Link
                href={`/sessions/${session.id}`}
                className="flex items-center justify-between gap-3 py-3.5 pl-3.5 pr-1 flex-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                  <div
                    className="size-11 sm:size-12 border border-border bg-secondary flex flex-col items-center justify-center shrink-0 font-mono leading-none"
                    style={{ borderRadius: "var(--radius-sm)" }}
                    aria-hidden="true"
                  >
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {monthShort}
                    </span>
                    <span className="text-base font-bold text-foreground mt-0.5 tabular-nums">
                      {dayNum}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-semibold font-heading group-hover:text-accent transition-colors text-sm sm:text-base truncate">
                      {session.name}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">
                      {parsedDate.toLocaleDateString("en-US", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                    {session.notes && (
                      <p className="text-xs text-muted-foreground mt-1 truncate max-w-md flex items-center gap-1">
                        <FileText className="size-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{session.notes}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge
                    variant="secondary"
                    className="tabular-nums text-xs font-mono gap-1 border border-border"
                  >
                    <Activity className="size-3 text-accent" aria-hidden="true" />
                    <span>
                      {session.matchCount} {session.matchCount === 1 ? "match" : "matches"}
                    </span>
                  </Badge>
                  <ChevronRight
                    className="size-4 text-muted-foreground group-hover:text-accent transition-colors hidden sm:block"
                    aria-hidden="true"
                  />
                </div>
              </Link>

              {isAdmin && (
                <AlertDialog>
                  <AlertDialogTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${session.name}`}
                        className="size-10 shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 focus-visible:opacity-100"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    }
                  />
                  <AlertDialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="flex items-center gap-2 font-heading">
                        <AlertTriangle className="size-4 text-destructive" aria-hidden="true" />
                        <span>Delete Session?</span>
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This will delete &ldquo;{session.name}&rdquo; along with all its teams,
                        pairs, and matches, and recalculate Elo ratings. This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => deleteSession(session.id)}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Delete Session
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <Card>
          <CardContent className="py-16 text-center flex flex-col items-center gap-2">
            <CalendarDays className="size-8 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
            <p className="text-foreground font-medium mt-1">
              {search || yearFilter !== "all" ? "No matching sessions" : "No sessions yet"}
            </p>
            <p className="text-sm text-muted-foreground">
              {search || yearFilter !== "all"
                ? "Try clearing your search or year filter."
                : "Create your first badminton session to start logging matches."}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
