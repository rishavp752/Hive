export default function Loading() {
  return (
    <div role="status" className="flex justify-center py-24">
      <span className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
