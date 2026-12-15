export default function OrderDetailLoading() {
  return (
    <div aria-busy="true" aria-label="Loading order">
      <div className="skeleton h-8 w-72" />
      <div className="skeleton mt-3 h-4 w-64" />
      <div className="skeleton mt-6 h-16 w-full rounded-[16px]" />
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-6">
          <div className="skeleton h-56 rounded-[22px]" />
          <div className="skeleton h-72 rounded-[18px]" />
        </div>
        <div className="space-y-6">
          <div className="skeleton h-80 rounded-[18px]" />
          <div className="skeleton h-56 rounded-[18px]" />
        </div>
      </div>
    </div>
  );
}
