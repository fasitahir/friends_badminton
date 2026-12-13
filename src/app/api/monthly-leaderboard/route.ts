import { NextRequest, NextResponse } from "next/server";
import { getMonthlyLeaderboard, getPlayers, getMatchesWithDetails } from "@/lib/data";
import { computeMonthlyEntries, currentMonthKey } from "@/lib/monthly";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const month = req.nextUrl.searchParams.get("month");
  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    return NextResponse.json({ error: "Invalid month" }, { status: 400 });
  }

  // If requesting the current month, compute it dynamically (live)
  if (month === currentMonthKey()) {
    const [players, matches] = await Promise.all([getPlayers(), getMatchesWithDetails()]);
    return NextResponse.json(computeMonthlyEntries(players ?? [], matches ?? [], month));
  }

  // Otherwise, load from saved snapshot
  const data = await getMonthlyLeaderboard(month);
  return NextResponse.json(data);
}
