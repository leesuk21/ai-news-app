"use server";

import { auth } from "@clerk/nextjs/server";
import { refresh } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import { saveArticleToNotion } from "@/lib/notion/save-article";

export type SaveToNotionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

/** 기사 1개를 Notion 데이터베이스에 저장하고 articles.notionPageId에 기록한다. */
export async function saveToNotionAction(articleId: number): Promise<SaveToNotionResult> {
  const { userId } = await auth();
  if (!userId) return { ok: false, message: "로그인이 필요해요." };
  // 서버 액션 인자는 클라이언트에서 오므로 형식을 다시 확인한다.
  if (!Number.isInteger(articleId) || articleId <= 0) {
    return { ok: false, message: "뉴스를 찾지 못했어요." };
  }

  const [article] = await db
    .select({
      titleKo: articles.titleKo,
      originalTitle: articles.originalTitle,
      summaryKo: articles.summaryKo,
      description: articles.description,
      originalUrl: articles.originalUrl,
      publishedAt: articles.publishedAt,
      notionPageId: articles.notionPageId,
      categoryName: categories.name,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(and(eq(articles.id, articleId), eq(articles.userId, userId)))
    .limit(1);

  if (!article) return { ok: false, message: "뉴스를 찾지 못했어요. 새로고침 후 다시 시도해 주세요." };
  if (article.notionPageId) return { ok: true, message: "이미 Notion에 저장한 뉴스예요." };

  try {
    const pageId = await saveArticleToNotion({
      title: article.titleKo ?? article.originalTitle,
      summary: article.summaryKo ?? article.description,
      categoryName: article.categoryName,
      originalUrl: article.originalUrl,
      publishedAt: article.publishedAt,
    });

    await db
      .update(articles)
      .set({ notionPageId: pageId })
      .where(
        and(eq(articles.id, articleId), eq(articles.userId, userId), isNull(articles.notionPageId)),
      );
    refresh();
    return { ok: true, message: "Notion에 저장했어요." };
  } catch (error) {
    console.error("[saveToNotionAction] Notion 저장 실패:", error);
    return { ok: false, message: "Notion에 저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}
