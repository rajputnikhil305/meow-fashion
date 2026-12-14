export function CategoryGridSkeleton({ count = 8 }) {
  return (
    <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 sm:gap-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="w-[132px] shrink-0 overflow-hidden rounded-lg border border-charcoal/10 bg-white sm:w-[155px] md:w-[175px] xl:w-[185px]"
        >
          <div className="skeleton-shimmer aspect-square max-h-[220px] w-full" />
          <div className="space-y-1.5 p-2">
            <div className="skeleton-shimmer mx-auto h-3 w-3/4 rounded" />
            <div className="skeleton-shimmer mx-auto h-2.5 w-1/2 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProductGridSkeleton({
  count = 6,
  carousel = false,
  gridClass = 'grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 sm:gap-4 xl:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]',
}) {
  if (carousel) {
    return (
      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 sm:gap-4">
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="w-[170px] shrink-0 overflow-hidden rounded-lg border border-charcoal/10 bg-white sm:w-[210px] md:w-[230px] xl:w-[245px]"
          >
            <div className="skeleton-shimmer aspect-[3/4] max-h-[340px] w-full" />
            <div className="space-y-2 p-2.5">
              <div className="skeleton-shimmer h-2.5 w-1/2 rounded" />
              <div className="skeleton-shimmer h-3.5 w-5/6 rounded" />
              <div className="skeleton-shimmer h-3.5 w-2/3 rounded" />
              <div className="skeleton-shimmer h-8 w-full rounded-md" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={gridClass}>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="overflow-hidden rounded-lg border border-charcoal/10 bg-white">
          <div className="skeleton-shimmer aspect-[3/4] max-h-[340px] w-full" />
          <div className="space-y-2 p-2.5">
            <div className="skeleton-shimmer h-2.5 w-1/2 rounded" />
            <div className="skeleton-shimmer h-3.5 w-5/6 rounded" />
            <div className="skeleton-shimmer h-3.5 w-2/3 rounded" />
            <div className="skeleton-shimmer h-8 w-full rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProductDetailsSkeleton() {
  return (
    <div className="w-full px-4 py-4 md:px-8 lg:px-12">
      <div className="skeleton-shimmer mb-4 h-4 w-56 rounded" />
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="mx-auto w-full max-w-[540px] space-y-3 lg:col-span-6 lg:mx-0">
          <div className="skeleton-shimmer aspect-[4/4.6] max-h-[650px] w-full max-w-[540px] rounded-xl" />
          <div className="flex gap-2.5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton-shimmer h-16 w-16 rounded-lg sm:h-20 sm:w-20" />
            ))}
          </div>
        </div>
        <div className="space-y-4 lg:col-span-6">
          <div className="flex gap-2">
            <div className="skeleton-shimmer h-6 w-24 rounded" />
            <div className="skeleton-shimmer h-6 w-28 rounded" />
          </div>
          <div className="skeleton-shimmer h-8 w-3/4 rounded" />
          <div className="skeleton-shimmer h-16 w-full rounded-xl" />
          <div className="skeleton-shimmer h-20 w-full rounded" />
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton-shimmer h-9 w-14 rounded-md" />
            ))}
          </div>
          <div className="flex gap-3">
            <div className="skeleton-shimmer h-12 flex-1 rounded-md" />
            <div className="skeleton-shimmer h-12 flex-1 rounded-md" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function JournalGridSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="overflow-hidden rounded-xl border border-charcoal/10 bg-white">
          <div className="skeleton-shimmer aspect-[16/10] w-full" />
          <div className="space-y-2 p-4">
            <div className="skeleton-shimmer h-3 w-20 rounded" />
            <div className="skeleton-shimmer h-5 w-4/5 rounded" />
            <div className="skeleton-shimmer h-3 w-full rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ListCardSkeleton({ count = 3 }) {
  return (
    <div className="w-full space-y-4 px-4 py-6 md:px-8 lg:px-12">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="rounded-xl border border-charcoal/10 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="skeleton-shimmer h-5 w-44 rounded" />
            <div className="skeleton-shimmer h-5 w-24 rounded" />
          </div>
          <div className="mt-4 space-y-2">
            <div className="skeleton-shimmer h-4 w-3/4 rounded" />
            <div className="skeleton-shimmer h-4 w-1/2 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 6 }) {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, cIdx) => (
            <div key={cIdx} className="skeleton-shimmer h-6 rounded" />
          ))}
        </div>
      ))}
    </div>
  );
}
