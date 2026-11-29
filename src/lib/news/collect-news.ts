import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { articles, type NewArticle } from "@/db/schema";
import type { NewsSource } from "./feeds";
import { fetchFeeds } from "./fetch-feeds";
import { MAX_PROCESS_PER_RUN } from "./process-pending";

const LOOKBACK_MS = 24 * 60 * 60 * 1000;
// 한 번에 새로 저장하는 기사 수 = Claude 처리 한도와 같게 맞춘다.
const MAX_NEW_PER_RUN = MAX_PROCESS_PER_RUN;

export type CollectResult = {
  added: number;
  failedSources: NewsSource[];
};

/**
 * 지난 24시간 동안 발행된 RSS 기사 중 아직 저장하지 않은 최신 기사 3개를 저장한다.
 * 번역·요약·분류(Claude)는 processPendingArticles가 titleKo가 null인 기사를 대상으로 처리한다.
 */
export async function collectNews(userId: string): Promise<CollectResult> {
  const since = new Date(Date.now() - LOOKBACK_MS);
  const results = await fetchFeeds(since);

  const failedSources = results.filter((r) => !r.ok).map((r) => r.source);

  // 같은 회차 안에서 겹치는 URL은 하나만 남긴다.
  const byUrl = new Map<string, NewArticle>();
  for (const result of results) {
    if (!result.ok) continue;
    for (const item of result.items) {
      if (byUrl.has(item.url)) continue;
      byUrl.set(item.url, {
        userId,
        source: item.source,
        originalTitle: item.title,
        originalUrl: item.url,
        description: item.description,
        publishedAt: item.publishedAt,
      });
    }
  }

  if (byUrl.size === 0) return { added: 0, failedSources };

  // 이미 저장된 URL을 빼고, 발행일 최신순으로 최대 3개만 저장한다.
  const existing = await db
    .select({ url: articles.originalUrl })
    .from(articles)
    .where(and(eq(articles.userId, userId), inArray(articles.originalUrl, [...byUrl.keys()])));
  for (const { url } of existing) byUrl.delete(url);

  const newest = [...byUrl.values()]
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
    .slice(0, MAX_NEW_PER_RUN);

  if (newest.length === 0) return { added: 0, failedSources };

  const inserted = await db
    .insert(articles)
    .values(newest)
    .onConflictDoNothing({ target: [articles.userId, articles.originalUrl] })
    .returning({ id: articles.id });

  return { added: inserted.length, failedSources };
}
