"use server";

import { auth } from "@clerk/nextjs/server";
import { refresh } from "next/cache";
import { collectNews } from "@/lib/news/collect-news";

export type FetchNewsState =
  | { status: "idle" }
  | { status: "done"; id: number; tone: "success" | "error"; message: string };

function buildMessage(added: number, failedSources: string[]) {
  const addedText = added > 0 ? `새 뉴스 ${added}개를 가져왔어요.` : "새 뉴스가 없어요.";
  if (failedSources.length === 0) return addedText;
  const failedText = `${failedSources.join(", ")} 피드를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.`;
  return added > 0 ? `${addedText} ${failedText}` : failedText;
}

export async function fetchNewsAction(): Promise<FetchNewsState> {
  const { userId } = await auth();
  if (!userId) {
    return { status: "done", id: Date.now(), tone: "error", message: "로그인이 필요해요." };
  }

  try {
    const { added, failedSources } = await collectNews(userId);
    if (added > 0) refresh();
    return {
      status: "done",
      id: Date.now(),
      tone: failedSources.length > 0 ? "error" : "success",
      message: buildMessage(added, failedSources),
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
