import "server-only";
import { callNotionTool, NotionError, withNotionMcp } from "./mcp";

export type NotionArticle = {
  title: string;
  summary: string | null;
  categoryName: string | null;
  originalUrl: string;
  publishedAt: Date;
};

// Notion rich text 한 조각의 최대 길이
const RICH_TEXT_MAX = 2000;

function richText(content: string) {
  return [{ type: "text", text: { content: content.slice(0, RICH_TEXT_MAX) } }];
}

/**
 * 기사를 .env.local의 NOTION_DATABASE_ID 데이터베이스('AI 뉴스 북마크')에 행으로 추가하고,
 * 만든 Notion 페이지 ID를 돌려준다.
 *
 * 데이터베이스 속성: 제목(title), 요약(rich_text), 카테고리(select), 날짜(date), 출처(url)
 * 카테고리 선택지가 없으면 Notion이 자동으로 추가한다.
 */
export async function saveArticleToNotion(article: NotionArticle): Promise<string> {
  const databaseId = process.env.NOTION_DATABASE_ID;
  if (!databaseId) throw new NotionError("NOTION_DATABASE_ID 환경 변수가 없어요.");

  return withNotionMcp(async (client) => {
    // Notion API 2025-09-03부터 행은 데이터베이스가 아니라 데이터 소스에 추가한다.
    const database = await callNotionTool<{ data_sources: { id: string }[] }>(
      client,
      "API-retrieve-a-database",
      { database_id: databaseId },
    );
    const dataSourceId = database.data_sources[0]?.id;
    if (!dataSourceId) throw new NotionError("Notion 데이터베이스에 데이터 소스가 없어요.");

    const properties: Record<string, unknown> = {
      제목: { title: richText(article.title) },
      요약: { rich_text: article.summary ? richText(article.summary) : [] },
      카테고리: { select: article.categoryName ? { name: article.categoryName } : null },
      날짜: { date: { start: article.publishedAt.toISOString() } },
      출처: { url: article.originalUrl },
    };

    const page = await callNotionTool<{ id: string }>(client, "API-post-page", {
      parent: { type: "data_source_id", data_source_id: dataSourceId },
      properties,
    });
    return page.id;
  });
}
