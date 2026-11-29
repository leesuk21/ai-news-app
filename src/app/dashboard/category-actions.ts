"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq, ne } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { categoryNameError, normalizeCategoryName } from "@/lib/category-name";

export type CategoryActionResult = { ok: true } | { ok: false; error: string };

const DUPLICATE_ERROR = "이미 있는 카테고리예요.";
const NOT_FOUND_ERROR = "카테고리를 찾을 수 없어요.";

// 서버 액션 인자는 클라이언트에서 오므로 형식을 다시 확인한다.
function isValidId(id: unknown): id is number {
  return typeof id === "number" && Number.isInteger(id) && id > 0;
}

function validateName(raw: unknown): { name: string } | { error: string } {
  if (typeof raw !== "string") return { error: "이름을 입력해 주세요." };
  const name = normalizeCategoryName(raw);
  const error = categoryNameError(name);
  return error ? { error } : { name };
}

async function requireUserId() {
  const { userId } = await auth();
  return userId;
}

export async function createCategoryAction(rawName: string): Promise<CategoryActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "로그인이 필요해요." };

  const validated = validateName(rawName);
  if ("error" in validated) return { ok: false, error: validated.error };

  try {
    // (userId, name) 유니크 제약에 걸리면 아무것도 넣지 않는다 → 중복으로 판단.
    const inserted = await db
      .insert(categories)
      .values({ userId, name: validated.name })
      .onConflictDoNothing({ target: [categories.userId, categories.name] })
      .returning({ id: categories.id });
    if (inserted.length === 0) return { ok: false, error: DUPLICATE_ERROR };
  } catch (error) {
    console.error("[createCategoryAction] 카테고리 추가 실패:", error);
    return { ok: false, error: "카테고리를 추가하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  refresh();
  return { ok: true };
}

export async function renameCategoryAction(
  id: number,
  rawName: string,
): Promise<CategoryActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "로그인이 필요해요." };
  if (!isValidId(id)) return { ok: false, error: NOT_FOUND_ERROR };

  const validated = validateName(rawName);
  if ("error" in validated) return { ok: false, error: validated.error };

  try {
    const [duplicate] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.userId, userId),
          eq(categories.name, validated.name),
          ne(categories.id, id),
        ),
      )
      .limit(1);
    if (duplicate) return { ok: false, error: DUPLICATE_ERROR };

    const updated = await db
      .update(categories)
      .set({ name: validated.name })
      .where(and(eq(categories.id, id), eq(categories.userId, userId)))
      .returning({ id: categories.id });
    if (updated.length === 0) return { ok: false, error: NOT_FOUND_ERROR };
  } catch (error) {
    console.error("[renameCategoryAction] 카테고리 이름 변경 실패:", error);
    return { ok: false, error: "이름을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  refresh();
  return { ok: true };
}

export async function deleteCategoryAction(id: number): Promise<CategoryActionResult> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "로그인이 필요해요." };
  if (!isValidId(id)) return { ok: false, error: NOT_FOUND_ERROR };

  try {
    // 이 카테고리의 기사는 FK(onDelete: set null)에 따라 '미분류'가 된다.
    await db
      .delete(categories)
      .where(and(eq(categories.id, id), eq(categories.userId, userId)));
  } catch (error) {
    console.error("[deleteCategoryAction] 카테고리 삭제 실패:", error);
    return { ok: false, error: "카테고리를 삭제하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  refresh();
  return { ok: true };
}
