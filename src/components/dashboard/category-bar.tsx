import Link from "next/link";

export type CategoryFilter = "all" | "uncategorized" | number;

type Chip = { key: string; label: string; href: string; active: boolean };

const baseChip =
  "inline-flex items-center rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";
const activeChip = "bg-indigo-600 text-white dark:bg-indigo-500";
const inactiveChip =
  "border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800";

export function CategoryBar({
  categories,
  selected,
  showUncategorized,
}: {
  categories: { id: number; name: string }[];
  selected: CategoryFilter;
  showUncategorized: boolean;
}) {
  const chips: Chip[] = [
    { key: "all", label: "전체", href: "/dashboard", active: selected === "all" },
    ...categories.map((c) => ({
      key: String(c.id),
      label: c.name,
      href: `/dashboard?category=${c.id}`,
      active: selected === c.id,
    })),
  ];
  if (showUncategorized) {
    chips.push({
      key: "uncategorized",
      label: "미분류",
      href: "/dashboard?category=uncategorized",
      active: selected === "uncategorized",
    });
  }

  return (
    <nav
      aria-label="카테고리"
      className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0"
    >
      <ul className="flex w-max items-center gap-2">
        {chips.map((chip) => (
          <li key={chip.key}>
            <Link
              href={chip.href}
              aria-current={chip.active ? "page" : undefined}
              className={`${baseChip} ${chip.active ? activeChip : inactiveChip}`}
            >
              {chip.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
