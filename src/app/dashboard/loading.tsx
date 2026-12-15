export default function DashboardLoading() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <div className="skeleton h-8 w-56" />
      <div className="skeleton mt-3 h-4 w-80 max-w-full" />
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="skeleton h-32 rounded-[18px]" />
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.55fr_0.85fr]">
        <div className="skeleton h-80 rounded-[18px]" />
        <div className="skeleton h-80 rounded-[18px]" />
      </div>
    </div>
  );
}
