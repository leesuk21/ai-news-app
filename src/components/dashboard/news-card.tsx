import type { Article } from "@/db/schema";
import { categoryColor } from "@/lib/category-color";
import { NotionSaveButton } from "./notion-save-button";

export type NewsCardArticle = Pick<
  Article,
  | "id"
  | "categoryId"
  | "source"
  | "originalUrl"
  | "originalTitle"
  | "description"
  | "titleKo"
  | "summaryKo"
  | "publishedAt"
  | "notionPageId"
> & { categoryName: string | null };

const TIME_ZONE = "Asia/Seoul";

function formatPublishedAt(date: Date, now: Date) {
  const year = (d: Date) =>
    new Intl.DateTimeFormat("ko-KR", { timeZone: TIME_ZONE, year: "numeric" }).format(d);
  const sameYear = year(date) === year(now);
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: TIME_ZONE,
    year: sameYear ? undefined : "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function NewsCard({ article, now }: { article: NewsCardArticle; now: Date }) {
  // 카테고리가 삭제되어 이름이 없으면 '미분류'(무채색)로 표시한다.
  const color = categoryColor(article.categoryName === null ? null : article.categoryId);

  return (
    <article className="flex h-full flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-500">
        <span className={`rounded-full px-2.5 py-0.5 ${color.soft}`}>
          {article.categoryName ?? "미분류"}
        </span>
        <span>{article.source}</span>
        <span aria-hidden>·</span>
        <time dateTime={article.publishedAt.toISOString()}>
          {formatPublishedAt(article.publishedAt, now)}
        </time>
      </div>

      <h2 className="line-clamp-2 text-base font-semibold leading-snug break-keep text-zinc-900 sm:text-lg dark:text-zinc-100">
        {article.titleKo ?? article.originalTitle}
      </h2>

      {/* Claude로 처리하기 전에는 원문 제목·설명을 대신 보여 준다. */}
      {(article.summaryKo ?? article.description) && (
        <p className="line-clamp-4 text-sm leading-relaxed break-keep text-zinc-600 dark:text-zinc-400">
          {article.summaryKo ?? article.description}
        </p>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
        <a
          href={article.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded text-sm font-medium text-indigo-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-400"
        >
          원문 보기 <span aria-hidden>↗</span>
        </a>
        <NotionSaveButton articleId={article.id} saved={article.notionPageId !== null} />
      </div>
    </article>
  );
}
