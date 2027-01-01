export default function Loading() {
  return (
    <div className="container-page py-10" aria-busy="true" aria-label="در حال بارگذاری">
      <div className="skeleton h-6 w-44" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <div className="skeleton aspect-[16/9] w-full rounded-2xl" />
          <div className="skeleton h-8 w-2/3" />
          <div className="skeleton h-4 w-1/2" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="skeleton h-16" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="skeleton h-64 w-full rounded-2xl" />
          <div className="skeleton h-36 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
