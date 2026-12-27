"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="max-w-md mx-auto px-6 py-24 text-center space-y-4">
      <h1 className="font-display text-xl font-semibold text-text">Something went wrong</h1>
      <p className="text-sm text-muted">Please try again in a moment.</p>
      <button type="button" onClick={reset} className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm">
        Try again
      </button>
    </div>
  );
}
