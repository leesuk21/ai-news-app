"use client";

import { useState, useTransition } from "react";
import { saveToNotionAction } from "@/app/dashboard/notion-actions";
import { Toast, type ToastMessage } from "@/components/toast";

function Spinner() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" fill="none" className="size-4 animate-spin">
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="2" opacity="0.25" />
      <path d="M17 10a7 7 0 0 0-7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function SavedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
      <span aria-hidden>✓</span> 저장됨
    </span>
  );
}

export function NotionSaveButton({ articleId, saved }: { articleId: number; saved: boolean }) {
  const [pending, startTransition] = useTransition();
  // 저장 직후 서버 데이터가 새로 오기 전에도 바로 '저장됨'으로 바꾼다.
  const [savedNow, setSavedNow] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  if (saved || savedNow) {
    return (
      <>
        <SavedBadge />
        <Toast toast={toast} />
      </>
    );
  }

  function handleClick() {
    startTransition(async () => {
      const result = await saveToNotionAction(articleId);
      if (result.ok) setSavedNow(true);
      setToast({ id: Date.now(), tone: result.ok ? "success" : "error", message: result.message });
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-busy={pending}
        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors duration-150 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-wait disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
      >
        {pending && <Spinner />}
        {pending ? "저장 중…" : "뉴스 저장"}
      </button>
      <Toast toast={toast} />
    </>
  );
}
