"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[GlobalError]", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-neutral-950 text-neutral-100 font-sans p-6">
        <div className="max-w-md w-full border border-neutral-800 bg-neutral-900 p-8 text-center space-y-4">
          <p className="text-xs font-mono uppercase tracking-widest text-neutral-400">
            Shuttle Stats · System Error
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
          <p className="text-sm text-neutral-400">
            An unexpected application error occurred. Reload or try recovering below.
          </p>
          {error.digest && (
            <p className="text-xs font-mono text-neutral-500">Ref: {error.digest}</p>
          )}
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium bg-red-600 hover:bg-red-500 text-white transition-colors"
          >
            Reload App
          </button>
        </div>
      </body>
    </html>
  );
}
