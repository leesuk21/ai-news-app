import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { and, asc, count, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import { CategoryBar, type CategoryFilter } from "@/components/dashboard/category-bar";
import { FetchNewsButton } from "@/components/dashboard/fetch-news-button";
import { NewsCard } from "@/components/dashboard/news-card";
import { NewsGridSkeleton } from "@/components/dashboard/news-grid-skeleton";
import { Pagination } from "@/components/dashboard/pagination";

const PAGE_SIZE = 9;

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
      {/* 인증 정보와 searchParams는 요청 시점 데이터이므로 Suspense 안에서 읽는다 (cacheComponents). */}
      <Suspense fallback={<DashboardFallback />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function parseFilter(value: string | string[] | undefined): CategoryFilter {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "uncategorized") return "uncategorized";
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : "all";
}

function parsePage(value: string | string[] | undefined): number {
  const raw = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(raw) && raw > 0 ? raw : 1;
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard">["searchParams"];
}) {
  const { userId } = await auth();
  if (!userId) return null; // 레이아웃에서 로그인 화면을 보여 준다.

  const params = await searchParams;
  const filter = parseFilter(params.category);
  const requestedPage = parsePage(params.page);

  const articleFilter =
    filter === "all"
      ? eq(articles.userId, userId)
      : filter === "uncategorized"
        ? and(eq(articles.userId, userId), isNull(articles.categoryId))
        : and(eq(articles.userId, userId), eq(articles.categoryId, filter));

  const [categoryRows, [{ total }], uncategorizedRows] = await Promise.all([
    // 카테고리별 기사 수는 삭제 확인 문구("뉴스 N개는 '미분류'로 이동해요")에 쓴다.
    db
      .select({ id: categories.id, name: categories.name, count: count(articles.id) })
      .from(categories)
      .leftJoin(articles, eq(articles.categoryId, categories.id))
      .where(eq(categories.userId, userId))
      .groupBy(categories.id)
      .orderBy(asc(categories.createdAt), asc(categories.id)),
    db.select({ total: count() }).from(articles).where(articleFilter),
    db
      .select({ id: articles.id })
      .from(articles)
      .where(and(eq(articles.userId, userId), isNull(articles.categoryId)))
      .limit(1),
  ]);

  // 범위를 벗어난 페이지 번호는 마지막 페이지로 맞춘다.
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const articleRows = await db
    .select({
      id: articles.id,
      categoryId: articles.categoryId,
      source: articles.source,
      originalUrl: articles.originalUrl,
      originalTitle: articles.originalTitle,
      description: articles.description,
      titleKo: articles.titleKo,
      summaryKo: articles.summaryKo,
      publishedAt: articles.publishedAt,
      notionPageId: articles.notionPageId,
      categoryName: categories.name,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(articleFilter)
    .orderBy(desc(articles.publishedAt), desc(articles.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  const now = new Date();

  return (
    <>
      <PageHeading count={total} />
      <CategoryBar
        categories={categoryRows}
        selected={filter}
        showUncategorized={uncategorizedRows.length > 0 || filter === "uncategorized"}
      />
      {articleRows.length === 0 ? (
        <EmptyState filtered={filter !== "all"} />
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {articleRows.map((article) => (
            <li key={article.id}>
              <NewsCard article={article} now={now} />
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} totalPages={totalPages} category={filter} />
    </>
  );
}

function PageHeading({ count }: { count?: number }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          오늘의 AI 뉴스
        </h1>
        <p className="mt-1 h-5 text-sm text-zinc-500">
          {count === undefined ? "" : `기사 ${count}개`}
        </p>
      </div>
      <FetchNewsButton />
    </div>
  );
}

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-zinc-300 px-6 py-16 text-center dark:border-zinc-700">
      <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
        {filtered ? "이 카테고리에는 아직 뉴스가 없어요" : "아직 수집한 뉴스가 없어요"}
      </p>
      {!filtered && (
        <p className="text-sm text-zinc-500">
          &apos;뉴스 가져오기&apos;를 눌러 최신 AI 뉴스를 받아 보세요.
        </p>
      )}
    </div>
  );
}

function DashboardFallback() {
  return (
    <>
      <PageHeading />
      <div className="flex gap-2" aria-hidden>
        {[16, 20, 24, 20].map((w, i) => (
          <div
            key={i}
            className="h-9 animate-pulse rounded-full bg-zinc-200 dark:bg-zinc-800"
            style={{ width: `${w * 4}px` }}
          />
        ))}
      </div>
      <NewsGridSkeleton />
    </>
  );
}
