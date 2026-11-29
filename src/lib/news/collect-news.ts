import "server-only";
import { db } from "@/db";
import { articles, type NewArticle } from "@/db/schema";
import type { NewsSource } from "./feeds";
import { fetchFeeds } from "./fetch-feeds";

const LOOKBACK_MS = 24 * 60 * 60 * 1000;

export type CollectResult = {
  added: number;
  failedSources: NewsSource[];
};

/**
 * 지난 24시간 동안 발행된 RSS 기사를 수집해 사용자의 articles에 저장한다.
 * 이미 저장된 기사(같은 원문 URL)는 건너뛴다.
 * 번역·요약·분류(Claude)는 이후 단계에서 titleKo가 null인 기사를 대상으로 처리한다.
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

  const inserted = await db
    .insert(articles)
    .values([...byUrl.values()])
    .onConflictDoNothing({ target: [articles.userId, articles.originalUrl] })
    .returning({ id: articles.id });

  return { added: inserted.length, failedSources };
}
