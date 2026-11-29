"use server";

import { auth } from "@clerk/nextjs/server";
import { refresh } from "next/cache";
import { collectNews } from "@/lib/news/collect-news";
import { ensureDefaultCategories } from "@/lib/news/default-categories";
import {
  classifyUncategorizedArticles,
  processPendingArticles,
} from "@/lib/news/process-pending";

export type FetchNewsState =
  | { status: "idle" }
  | { status: "done"; id: number; tone: "success" | "error"; message: string };

function buildMessage({
  added,
  failedSources,
  processFailed,
  classified,
  classifyFailed,
}: {
  added: number;
  failedSources: string[];
  processFailed: number;
  classified: number;
  classifyFailed: boolean;
}) {
  const parts = [added > 0 ? `새 뉴스 ${added}개를 가져왔어요.` : "새 뉴스가 없어요."];
  if (failedSources.length > 0) {
    const failedText = `${failedSources.join(", ")} 피드를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.`;
    if (added > 0) parts.push(failedText);
    else parts[0] = failedText;
  }
  if (processFailed > 0) {
    parts.push(`${processFailed}개는 번역하지 못했어요. 다시 누르면 재시도해요.`);
  }
  if (classified > 0) parts.push(`미분류 뉴스 ${classified}개를 분류했어요.`);
  if (classifyFailed) parts.push("미분류 뉴스를 분류하지 못했어요. 다시 누르면 재시도해요.");
  return parts.join(" ");
}

export async function fetchNewsAction(): Promise<FetchNewsState> {
  const { userId } = await auth();
  if (!userId) {
    return { status: "done", id: Date.now(), tone: "error", message: "로그인이 필요해요." };
  }

  try {
    // 처음 쓰는 사용자면 기본 카테고리를 만들어 바로 분류할 수 있게 한다.
    await ensureDefaultCategories(userId);
    const { added, failedSources } = await collectNews(userId);
    // 이번에 저장한 기사 + 이전에 처리 실패한 기사를 최대 3개까지 번역·요약·분류한다.
    const { processed, failed } = await processPendingArticles(userId);
    // 번역은 됐지만 미분류인 기사를 현재 카테고리 기준으로 분류한다.
    const { classified, failed: classifyFailed } = await classifyUncategorizedArticles(userId);
    if (added > 0 || processed > 0 || classified > 0) refresh();
    return {
      status: "done",
      id: Date.now(),
      tone: failedSources.length > 0 || failed > 0 || classifyFailed ? "error" : "success",
      message: buildMessage({ added, failedSources, processFailed: failed, classified, classifyFailed }),
    };
  } catch (error) {
    console.error("[fetchNewsAction] 뉴스 수집 실패:", error);
    return {
      status: "done",
      id: Date.now(),
      tone: "error",
      message: "뉴스를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.",
    };
  }
}
