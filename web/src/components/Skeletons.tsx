export function ProductGridSkeleton() {
  return (
    <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-xl border bg-white p-3">
          <div className="aspect-[3/4] w-full rounded-lg bg-gray-200" />
          <div className="mt-3 h-4 w-4/5 rounded bg-gray-200" />
          <div className="mt-2 h-4 w-2/5 rounded bg-gray-200" />
        </div>
      ))}
    </div>
  );
}
