import type { Article } from "@/db/schema";

export type NewsCardArticle = Pick<
  Article,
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
  const categorized = article.categoryName !== null;

  return (
    <article className="flex h-full flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-500">
        <span
          className={
            categorized
              ? "rounded-full bg-indigo-50 px-2.5 py-0.5 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
              : "rounded-full bg-zinc-100 px-2.5 py-0.5 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
          }
        >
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
        {article.notionPageId ? (
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
            <span aria-hidden>✓</span> 저장됨
          </span>
        ) : (
          // Notion 저장 기능은 다음 단계에서 연결한다.
          <button
            type="button"
            disabled
            title="Notion 저장은 아직 준비 중이에요"
            className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors duration-150 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Notion 저장
          </button>
        )}
      </div>
    </article>
  );
}
