export default function MarketplaceLoading() {
  return (
    <div className="container-page py-12 lg:py-16" aria-busy="true" aria-label="Loading marketplace">
      <div className="skeleton h-6 w-28" />
      <div className="skeleton mt-5 h-12 w-full max-w-2xl" />
      <div className="skeleton mt-4 h-5 w-full max-w-xl" />
      <div className="skeleton mt-8 h-44 w-full rounded-[18px]" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="card p-5">
            <div className="flex items-center justify-between">
              <div className="skeleton h-10 w-36" />
              <div className="skeleton h-6 w-24 rounded-full" />
            </div>
            <div className="skeleton mt-5 h-10 w-44" />
            <div className="skeleton mt-4 h-6 w-full" />
            <div className="skeleton mt-5 h-12 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
