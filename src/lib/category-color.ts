// 카테고리별 색. 필터 칩과 뉴스 카드 배지가 같은 색을 쓴다.
// Tailwind가 클래스를 찾을 수 있도록 클래스 이름을 문자열 그대로 적는다(동적 조합 금지).

export type CategoryColor = {
  /** 카드 배지, 선택되지 않은 칩의 배경·글자 */
  soft: string;
  /** 선택되지 않은 칩의 호버 */
  softHover: string;
  /** 선택된 칩 (흰 글자 대비 4.5:1 이상인 700 단계) */
  solid: string;
};

const PALETTE: CategoryColor[] = [
  {
    soft: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    softHover: "hover:bg-blue-100 dark:hover:bg-blue-900",
    solid: "bg-blue-700 text-white",
  },
  {
    soft: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
    softHover: "hover:bg-emerald-100 dark:hover:bg-emerald-900",
    solid: "bg-emerald-700 text-white",
  },
  {
    soft: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    softHover: "hover:bg-amber-100 dark:hover:bg-amber-900",
    solid: "bg-amber-700 text-white",
  },
  {
    soft: "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
    softHover: "hover:bg-rose-100 dark:hover:bg-rose-900",
    solid: "bg-rose-700 text-white",
  },
  {
    soft: "bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
    softHover: "hover:bg-violet-100 dark:hover:bg-violet-900",
    solid: "bg-violet-700 text-white",
  },
  {
    soft: "bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
    softHover: "hover:bg-teal-100 dark:hover:bg-teal-900",
    solid: "bg-teal-700 text-white",
  },
  {
    soft: "bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
    softHover: "hover:bg-orange-100 dark:hover:bg-orange-900",
    solid: "bg-orange-700 text-white",
  },
  {
    soft: "bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-950 dark:text-fuchsia-300",
    softHover: "hover:bg-fuchsia-100 dark:hover:bg-fuchsia-900",
    solid: "bg-fuchsia-700 text-white",
  },
];

/** '미분류'(카테고리 없음)는 무채색 */
export const UNCATEGORIZED_COLOR: CategoryColor = {
  soft: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
  softHover: "hover:bg-zinc-200 dark:hover:bg-zinc-700",
  solid: "bg-zinc-700 text-white",
};

/**
 * 카테고리 ID로 색을 고른다. 이름을 바꾸거나 다른 카테고리를 지워도 색이 바뀌지 않는다.
 * 같은 사용자의 카테고리는 ID가 연속으로 매겨지므로 이웃한 칩끼리 색이 겹치지 않는다.
 */
export function categoryColor(id: number | null): CategoryColor {
  if (id === null) return UNCATEGORIZED_COLOR;
  return PALETTE[(id - 1) % PALETTE.length];
}
