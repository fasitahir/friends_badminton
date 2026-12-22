import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-3.5 w-44" />
      </div>

      {/* 4-column stat cluster */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border-y border-border bg-card/50">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col gap-2 px-4 py-6 sm:px-8 border-r border-border last:border-r-0"
          >
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>

      {/* Leaderboard + Recent Log split */}
      <div className="grid grid-cols-1 md:grid-cols-5 lg:grid-cols-12 gap-8">
        <div className="md:col-span-3 lg:col-span-8 flex flex-col gap-3">
          <div className="flex gap-2">
            <Skeleton className="h-9 w-36" />
            <Skeleton className="h-9 w-36" />
          </div>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
        <div className="md:col-span-2 lg:col-span-4 flex flex-col gap-3">
          <Skeleton className="h-5 w-28" />
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
