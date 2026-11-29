import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, settings } from "@/db/schema";

// PRD 4.5 기본 카테고리(초기값)
export const DEFAULT_CATEGORY_NAMES = [
  "연구 & 논문",
  "제품 & 출시",
  "산업 & 비즈니스",
  "정책 & 규제",
] as const;

// 기본 카테고리를 한 번 만들었는지 기록하는 settings 키.
// 사용자가 나중에 카테고리를 모두 지워도 다시 만들지 않는다.
const SEEDED_KEY = "default_categories_seeded";

/** 처음 쓰는 사용자이고 카테고리가 하나도 없으면 기본 카테고리를 만든다. */
export async function ensureDefaultCategories(userId: string): Promise<void> {
  const [seeded] = await db
    .select({ value: settings.value })
    .from(settings)
    .where(and(eq(settings.userId, userId), eq(settings.key, SEEDED_KEY)))
    .limit(1);
  if (seeded) return;

  const [existing] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.userId, userId))
    .limit(1);

  if (!existing) {
    await db
      .insert(categories)
      .values(DEFAULT_CATEGORY_NAMES.map((name) => ({ userId, name })))
      .onConflictDoNothing({ target: [categories.userId, categories.name] });
  }

  await db
    .insert(settings)
    .values({ userId, key: SEEDED_KEY, value: "true" })
    .onConflictDoNothing({ target: [settings.userId, settings.key] });
}
