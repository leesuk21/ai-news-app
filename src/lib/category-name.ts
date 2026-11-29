// 카테고리 이름 규칙. 서버 액션과 클라이언트 입력창이 함께 쓴다.

export const CATEGORY_NAME_MAX = 20;

// 필터 칩에서 이미 쓰는 이름이라 카테고리 이름으로 쓸 수 없다.
const RESERVED_NAMES = new Set(["전체", "미분류"]);

export function normalizeCategoryName(raw: string) {
  return raw.trim().replace(/\s+/g, " ");
}

/** 문제가 없으면 null, 있으면 사용자에게 보여 줄 이유를 돌려준다. */
export function categoryNameError(name: string): string | null {
  if (!name) return "이름을 입력해 주세요.";
  if (name.length > CATEGORY_NAME_MAX) return `${CATEGORY_NAME_MAX}자 이내로 입력해 주세요.`;
  if (RESERVED_NAMES.has(name)) return `'${name}'은(는) 쓸 수 없는 이름이에요.`;
  return null;
}
