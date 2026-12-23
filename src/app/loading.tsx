import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-7">
      {/* Masthead */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-20" />
        </div>
      </div>

      {/* Balanced 4-Stat Club Front Strip */}
      <div
        className="grid grid-cols-2 xl:grid-cols-4 border border-border bg-card surface-card overflow-hidden"
        style={{ borderRadius: "var(--radius)" }}
      >
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col gap-3 p-4 sm:p-5 border-r border-b xl:border-b-0 border-border last:border-r-0"
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-20" />
            <Skeleton className="h-4 w-32" />
          </div>
        ))}
      </div>

      {/* Standings + Club Rail split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7">
        <div
          className="xl:col-span-8 border border-border bg-card surface-card overflow-hidden"
          style={{ borderRadius: "var(--radius)" }}
        >
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <Skeleton className="h-9 w-52" />
            <Skeleton className="h-9 w-40" />
          </div>
          <div className="p-5 flex flex-col gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </div>

        <div className="xl:col-span-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-6">
          <div
            className="border border-border bg-card surface-card p-5 flex flex-col gap-3"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Skeleton className="h-5 w-28" />
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
          <div
            className="border border-border bg-card surface-card p-5 flex flex-col gap-3"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Skeleton className="h-5 w-32" />
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
