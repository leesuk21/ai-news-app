import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import * as z from "zod/v4";
import { anthropic, CLAUDE_MODEL } from "@/lib/ai/claude";
import type { Article } from "@/db/schema";

export type ArticleInput = Pick<Article, "source" | "originalTitle" | "description">;

export type ProcessedArticle = {
  titleKo: string;
  summaryKo: string;
  // 카테고리가 하나도 없으면 null(미분류)
  category: string | null;
};

const SYSTEM_PROMPT = `당신은 해외 AI 뉴스를 한국 독자에게 전하는 뉴스 편집자입니다.
영문 기사의 제목과 설명을 받아 다음을 작성합니다.

- titleKo: 자연스러운 한국어 기사 제목. 직역보다 뜻이 잘 통하게 쓰되, 회사·제품·모델 이름 같은 고유명사는 원어 그대로 둡니다.
- summaryKo: 기사의 핵심을 한국어 기사체(~했다, ~이다)로 3문장 이내로 요약합니다. 주어진 내용에 없는 사실이나 추측은 덧붙이지 않습니다.
- category: 제시된 카테고리 목록 중 기사에 가장 잘 맞는 하나를 고릅니다. 애매하면 '기타'처럼 포괄적인 카테고리가 있을 때 그것을 고릅니다.`;

function buildUserMessage(article: ArticleInput, categoryNames: string[]) {
  const lines = [
    `출처: ${article.source}`,
    `원문 제목: ${article.originalTitle}`,
    article.description
      ? `원문 설명: ${article.description}`
      : "원문 설명: (없음. 제목만으로 한두 문장으로 짧게 요약하세요.)",
  ];
  if (categoryNames.length > 0) {
    lines.push(`카테고리 목록: ${categoryNames.join(", ")}`);
  }
  return lines.join("\n");
}

function buildSchema(categoryNames: string[]) {
  const base = {
    titleKo: z.string().describe("한국어로 번역한 기사 제목"),
    summaryKo: z.string().describe("3문장 이내의 한국어 요약"),
  };
  if (categoryNames.length === 0) return z.object(base);
  return z.object({
    ...base,
    category: z
      .enum(categoryNames as [string, ...string[]])
      .describe("카테고리 목록 중 하나"),
  });
}

/**
 * 기사 1개를 Claude로 번역·요약·분류한다.
 * 카테고리는 구조화 출력의 enum으로 제한해 목록 밖 이름이 나오지 않게 한다.
 * 실패하면 예외를 던진다(호출하는 쪽에서 기사별로 처리).
 */
export async function processArticle(
  article: ArticleInput,
  categoryNames: string[],
): Promise<ProcessedArticle> {
  // Haiku는 서버 측 fallback을 지원하지 않으므로, 거절되면 실패로 처리하고 다음 실행 때 재시도한다.
  const response = await anthropic.messages.parse({
    model: CLAUDE_MODEL,
    max_tokens: 2048,
    output_config: {
      effort: "low",
      format: zodOutputFormat(buildSchema(categoryNames)),
    },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildUserMessage(article, categoryNames) }],
  });

  if (response.stop_reason === "refusal") {
    throw new Error(`Claude가 처리를 거절했어요 (${response.stop_details?.category ?? "unknown"})`);
  }
  const parsed = response.parsed_output;
  if (!parsed) {
    throw new Error(`Claude 응답을 해석하지 못했어요 (stop_reason: ${response.stop_reason})`);
  }

  return {
    titleKo: parsed.titleKo.trim(),
    summaryKo: parsed.summaryKo.trim(),
    category: "category" in parsed ? (parsed.category as string) : null,
  };
}

export type ClassifyInput = { id: number; titleKo: string; summaryKo: string | null };

const CLASSIFY_SYSTEM_PROMPT = `당신은 AI 뉴스를 카테고리별로 정리하는 편집자입니다.
각 기사의 제목과 요약을 보고, 제시된 카테고리 목록 중 가장 잘 맞는 하나를 고릅니다.
애매하면 '기타'처럼 포괄적인 카테고리가 있을 때 그것을 고릅니다. 모든 기사에 대해 id와 category를 돌려줍니다.`;

/**
 * 이미 번역·요약된 기사들을 한 번의 호출로 분류만 한다(카테고리가 없던 시절에 저장된 기사 등).
 * 돌려받은 결과 중 요청한 id만 사용한다.
 */
export async function classifyArticles(
  items: ClassifyInput[],
  categoryNames: string[],
): Promise<Map<number, string>> {
  if (items.length === 0 || categoryNames.length === 0) return new Map();

  const schema = z.object({
    results: z.array(
      z.object({
        id: z.number().int(),
        category: z.enum(categoryNames as [string, ...string[]]),
      }),
    ),
  });

  const list = items
    .map((a) => `- id: ${a.id}\n  제목: ${a.titleKo}\n  요약: ${a.summaryKo ?? "(없음)"}`)
    .join("\n");

  const response = await anthropic.messages.parse({
    model: CLAUDE_MODEL,
    max_tokens: 4096,
    output_config: { effort: "low", format: zodOutputFormat(schema) },
    system: CLASSIFY_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `카테고리 목록: ${categoryNames.join(", ")}\n\n기사 목록:\n${list}`,
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    throw new Error(`Claude가 분류를 거절했어요 (${response.stop_details?.category ?? "unknown"})`);
  }
  const parsed = response.parsed_output;
  if (!parsed) {
    throw new Error(`Claude 분류 응답을 해석하지 못했어요 (stop_reason: ${response.stop_reason})`);
  }

  const requested = new Set(items.map((a) => a.id));
  const result = new Map<number, string>();
  for (const { id, category } of parsed.results) {
    if (requested.has(id)) result.set(id, category);
  }
  return result;
}

export function describeError(error: unknown): string {
  if (error instanceof Anthropic.APIError) return `API ${error.status}: ${error.message}`;
  return error instanceof Error ? error.message : String(error);
}
