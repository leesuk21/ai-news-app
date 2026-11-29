const block = "animate-pulse rounded bg-zinc-200 dark:bg-zinc-800";

export function NewsGridSkeleton() {
  return (
    <ul
      aria-busy="true"
      aria-label="뉴스를 불러오는 중"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 6 }, (_, i) => (
        <li
          key={i}
          className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className={`${block} h-4 w-40`} />
          <div className={`${block} h-5 w-full`} />
          <div className={`${block} h-5 w-2/3`} />
          <div className={`${block} h-3.5 w-full`} />
          <div className={`${block} h-3.5 w-full`} />
          <div className={`${block} h-3.5 w-4/5`} />
          <div className="mt-2 flex justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800">
            <div className={`${block} h-4 w-16`} />
            <div className={`${block} h-8 w-24`} />
          </div>
        </li>
      ))}
    </ul>
  );
}
