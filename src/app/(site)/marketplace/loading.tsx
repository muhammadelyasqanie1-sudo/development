export default function MarketplaceLoading() {
  return (
    <div className="container-page py-12 lg:py-16" aria-busy="true" aria-label="Loading marketplace">
      <div className="skeleton h-6 w-28" />
      <div className="skeleton mt-5 h-12 w-full max-w-2xl" />
    </div>
  );
}
