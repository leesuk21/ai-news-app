import Parser from "rss-parser";
import { FEEDS, type Feed, type NewsSource } from "./feeds";

export type FeedItem = {
  source: NewsSource;
  title: string;
  url: string;
  publishedAt: Date;
  description: string | null;
};

export type FeedResult =
  | { source: NewsSource; ok: true; items: FeedItem[] }
  | { source: NewsSource; ok: false; error: string };

const parser = new Parser({
  timeout: 10_000,
  headers: {
    "User-Agent": "Mozilla/5.0 (compatible; AI-News-Collector/1.0)",
    Accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.8",
  },
});

function toFeedItem(source: NewsSource, item: Parser.Item): FeedItem | null {
  const url = item.link?.trim();
  const title = item.title?.trim();
  const rawDate = item.isoDate ?? item.pubDate;
  if (!url || !title || !rawDate) return null;

  const publishedAt = new Date(rawDate);
  if (Number.isNaN(publishedAt.getTime())) return null;

  const description = (item.contentSnippet ?? item.summary)?.trim() || null;
  return { source, title, url, publishedAt, description };
}

async function fetchFeed(feed: Feed, since: Date): Promise<FeedItem[]> {
  const output = await parser.parseURL(feed.url);
  return output.items
    .map((item) => toFeedItem(feed.source, item))
    .filter((item): item is FeedItem => item !== null && item.publishedAt >= since);
}

/**
 * 모든 피드를 동시에 가져와 `since` 이후에 발행된 기사만 돌려준다.
 * 한 피드가 실패해도 나머지 피드의 결과는 그대로 반환한다.
 */
export async function fetchFeeds(since: Date): Promise<FeedResult[]> {
  const settled = await Promise.allSettled(FEEDS.map((feed) => fetchFeed(feed, since)));

  return settled.map((result, i) => {
    const { source } = FEEDS[i];
    if (result.status === "fulfilled") return { source, ok: true, items: result.value };
    const error = result.reason instanceof Error ? result.reason.message : String(result.reason);
    console.error(`[fetchFeeds] ${source} 피드 수집 실패:`, error);
    return { source, ok: false, error };
  });
}
