"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { login } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  BroadcastCourtBlueprint,
  RacketShuttleCrest,
} from "@/components/brand/badminton-artifacts";

export function LoginForm() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const result = await login(formData);
    if (result.error) {
      setError(result.error);
      setLoading(false);
    } else {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <Card className="w-full max-w-sm relative overflow-hidden">
      <div className="relative border-b border-border/70 pb-4">
        <BroadcastCourtBlueprint
          showSpecs={false}
          opacity={0.07}
          className="absolute inset-0 size-full"
        />
        <CardHeader className="relative space-y-2 pb-0">
          <div className="flex items-center gap-2 text-muted-foreground font-mono text-[10px] uppercase tracking-[0.2em]">
            <RacketShuttleCrest size={20} className="text-foreground" />
            <span>Umpire &amp; Admin Desk</span>
          </div>
          <CardTitle className="text-2xl font-heading tracking-tight">Sign In</CardTitle>
          <CardDescription>
            Sign in to log live sets, manage court rotations, and update club rosters.
          </CardDescription>
        </CardHeader>
      </div>
      <CardContent className="pt-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              placeholder="Enter username"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter password"
              required
            />
          </div>
          {error && (
            <p
              role="alert"
              className="text-xs font-mono text-destructive border border-destructive/30 bg-destructive/10 px-3 py-2"
              style={{ borderRadius: "var(--radius)" }}
            >
              {error}
            </p>
          )}
          <Button type="submit" disabled={loading} className="w-full h-10">
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
