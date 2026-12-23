import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-6">
      {/* Masthead */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-20" />
        </div>
      </div>

      {/* Asymmetric Spotlight Hero (8 / 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div
          className="lg:col-span-8 border border-border bg-card surface-card p-6 flex flex-col gap-5"
          style={{ borderRadius: "var(--radius)" }}
        >
          <div className="flex justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <Skeleton className="size-12" />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-7 w-40" />
                <Skeleton className="h-4 w-48" />
              </div>
            </div>
            <Skeleton className="h-12 w-24" />
          </div>
        </div>

        <div
          className="lg:col-span-4 border border-border bg-card surface-card divide-y divide-border"
          style={{ borderRadius: "var(--radius)" }}
        >
          <div className="p-5 flex flex-col gap-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-32" />
          </div>
          <div className="p-5 flex flex-col gap-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-1.5 w-full" />
          </div>
        </div>
      </div>

      {/* Standings + Club Rail split (8 / 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          className="lg:col-span-8 border border-border bg-card surface-card overflow-hidden"
          style={{ borderRadius: "var(--radius)" }}
        >
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-8 w-36" />
          </div>
          <div className="p-4 flex flex-col gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-5">
          <div
            className="border border-border bg-card surface-card p-5 flex flex-col gap-3"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Skeleton className="h-4 w-28" />
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
          <div
            className="border border-border bg-card surface-card p-5 flex flex-col gap-3"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Skeleton className="h-4 w-32" />
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
