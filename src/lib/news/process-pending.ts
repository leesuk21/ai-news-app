import "server-only";
import { and, asc, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import { classifyArticles, describeError, processArticle } from "./process-article";

// 한 번에 Claude로 처리하는 최대 기사 수 (PRD: 비용 관리)
export const MAX_PROCESS_PER_RUN = 3;

export type ProcessResult = {
  processed: number;
  failed: number;
};

/**
 * 아직 Claude로 처리하지 않은 기사(titleKo가 null)를 최신순으로 최대 3개 골라
 * 번역·요약·분류한 뒤 저장한다. 실패한 기사는 null로 남아 다음 실행 때 다시 처리된다.
 */
export async function processPendingArticles(userId: string): Promise<ProcessResult> {
  const [pending, userCategories] = await Promise.all([
    db
      .select({
        id: articles.id,
        source: articles.source,
        originalTitle: articles.originalTitle,
        description: articles.description,
      })
      .from(articles)
      .where(and(eq(articles.userId, userId), isNull(articles.titleKo)))
      .orderBy(desc(articles.publishedAt))
      .limit(MAX_PROCESS_PER_RUN),
    db
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(eq(categories.userId, userId))
      .orderBy(asc(categories.createdAt)),
  ]);

  if (pending.length === 0) return { processed: 0, failed: 0 };

  const categoryNames = userCategories.map((c) => c.name);
  const categoryIdByName = new Map(userCategories.map((c) => [c.name, c.id]));

  const settled = await Promise.allSettled(
    pending.map(async (article) => {
      const result = await processArticle(article, categoryNames);
      await db
        .update(articles)
        .set({
          titleKo: result.titleKo,
          summaryKo: result.summaryKo,
          categoryId: result.category ? (categoryIdByName.get(result.category) ?? null) : null,
        })
        .where(and(eq(articles.id, article.id), eq(articles.userId, userId)));
    }),
  );

  let failed = 0;
  settled.forEach((r, i) => {
    if (r.status === "rejected") {
      failed++;
      console.error(`[processPendingArticles] 기사 ${pending[i].id} 처리 실패:`, describeError(r.reason));
    }
  });

  return { processed: pending.length - failed, failed };
}

// 한 번에 다시 분류하는 미분류 기사 수 (한 번의 Claude 호출로 처리)
const MAX_CLASSIFY_PER_RUN = 20;

export type ClassifyResult = { classified: number; failed: boolean };

/**
 * 번역은 끝났지만 카테고리가 없는 기사(카테고리가 없던 때 저장됐거나 카테고리가 삭제된 기사)를
 * 현재 카테고리 목록 기준으로 분류한다. 번역·요약은 다시 하지 않는다.
 */
export async function classifyUncategorizedArticles(userId: string): Promise<ClassifyResult> {
  const [targets, userCategories] = await Promise.all([
    db
      .select({ id: articles.id, titleKo: articles.titleKo, summaryKo: articles.summaryKo })
      .from(articles)
      .where(
        and(
          eq(articles.userId, userId),
          isNotNull(articles.titleKo),
          isNull(articles.categoryId),
        ),
      )
      .orderBy(desc(articles.publishedAt))
      .limit(MAX_CLASSIFY_PER_RUN),
    db
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(eq(categories.userId, userId))
      .orderBy(asc(categories.createdAt)),
  ]);

  if (targets.length === 0 || userCategories.length === 0) {
    return { classified: 0, failed: false };
  }

  const categoryIdByName = new Map(userCategories.map((c) => [c.name, c.id]));

  let assignments: Map<number, string>;
  try {
    assignments = await classifyArticles(
      targets.map((t) => ({ id: t.id, titleKo: t.titleKo ?? "", summaryKo: t.summaryKo })),
      userCategories.map((c) => c.name),
    );
  } catch (error) {
    console.error("[classifyUncategorizedArticles] 분류 실패:", describeError(error));
    return { classified: 0, failed: true };
  }

  const updates = [...assignments].flatMap(([id, name]) => {
    const categoryId = categoryIdByName.get(name);
    if (!categoryId) return [];
    return [
      db
        .update(articles)
        // 그사이 다른 곳에서 분류됐으면 덮어쓰지 않는다.
        .set({ categoryId })
        .where(and(eq(articles.id, id), eq(articles.userId, userId), isNull(articles.categoryId))),
    ];
  });
  await Promise.all(updates);

  return { classified: updates.length, failed: false };
}
