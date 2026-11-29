import Link from "next/link";
import type { ReactNode } from "react";
import type { CategoryFilter } from "./category-bar";

// 현재 페이지 앞뒤로 보여 줄 번호 개수
const SIBLINGS = 2;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";
const itemBase =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors duration-150";
const inactiveItem = `${itemBase} ${focusRing} border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800`;
const activeItem = `${itemBase} ${focusRing} bg-indigo-600 text-white dark:bg-indigo-500`;
const disabledItem = `${itemBase} cursor-not-allowed border border-zinc-200 text-zinc-400 dark:border-zinc-800 dark:text-zinc-600`;

function pageHref(page: number, category: CategoryFilter) {
  const params = new URLSearchParams();
  if (category !== "all") params.set("category", String(category));
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/dashboard?${query}` : "/dashboard";
}

/**
 * 첫·마지막 페이지와 현재 페이지 앞뒤 SIBLINGS개를 보여 준다.
 * 번호가 이어지지 않는 자리에는 '…'를 넣는다.
 * 예) 100페이지 중 50 → 1 … 48 49 50 51 52 … 100
 */
export function visiblePages(page: number, totalPages: number): (number | "gap")[] {
  const start = Math.max(1, page - SIBLINGS);
  const end = Math.min(totalPages, page + SIBLINGS);

  const result: (number | "gap")[] = [];
  if (start > 1) {
    result.push(1);
    if (start > 2) result.push("gap");
  }
  for (let p = start; p <= end; p++) result.push(p);
  if (end < totalPages) {
    if (end < totalPages - 1) result.push("gap");
    result.push(totalPages);
  }
  return result;
}

function NavItem({
  href,
  disabled,
  label,
  children,
}: {
  href: string;
  disabled: boolean;
  label: string;
  children: ReactNode;
}) {
  return (
    <li>
      {disabled ? (
        <span aria-disabled="true" aria-label={label} className={disabledItem}>
          {children}
        </span>
      ) : (
        <Link href={href} aria-label={label} className={inactiveItem}>
          {children}
        </Link>
      )}
    </li>
  );
}

export function Pagination({
  page,
  totalPages,
  category,
}: {
  page: number;
  totalPages: number;
  category: CategoryFilter;
}) {
  if (totalPages <= 1) return null;

  const isFirst = page <= 1;
  const isLast = page >= totalPages;

  return (
    <nav aria-label="페이지" className="flex justify-center">
      <ul className="flex flex-wrap items-center justify-center gap-2">
        <NavItem href={pageHref(1, category)} disabled={isFirst} label="첫 페이지">
          처음
        </NavItem>
        <NavItem href={pageHref(page - 1, category)} disabled={isFirst} label="이전 페이지">
          이전
        </NavItem>

        {visiblePages(page, totalPages).map((p, i) =>
          p === "gap" ? (
            <li key={`gap-${i}`} aria-hidden className="px-1 text-sm text-zinc-500">
              …
            </li>
          ) : (
            <li key={p}>
              <Link
                href={pageHref(p, category)}
                aria-label={`${p}페이지`}
                aria-current={p === page ? "page" : undefined}
                className={p === page ? activeItem : inactiveItem}
              >
                {p}
              </Link>
            </li>
          ),
        )}

        <NavItem href={pageHref(page + 1, category)} disabled={isLast} label="다음 페이지">
          다음
        </NavItem>
        <NavItem href={pageHref(totalPages, category)} disabled={isLast} label="마지막 페이지">
          끝
        </NavItem>
      </ul>
    </nav>
  );
}
