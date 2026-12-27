import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-md mx-auto px-6 py-24 text-center space-y-4">
      <h1 className="font-display text-xl font-semibold text-text">Page not found</h1>
      <p className="text-sm text-muted">This page does not exist or was removed.</p>
      <Link href="/" className="text-primary text-sm font-medium hover:underline">
        Go to home
      </Link>
    </div>
  );
}
