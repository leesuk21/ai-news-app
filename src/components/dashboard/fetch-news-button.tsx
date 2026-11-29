"use client";

import { useActionState } from "react";
import { fetchNewsAction, type FetchNewsState } from "@/app/dashboard/actions";
import { Toast } from "@/components/toast";

const initialState: FetchNewsState = { status: "idle" };

function RefreshIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-4 ${spinning ? "animate-spin" : ""}`}
    >
      <path d="M16.5 10a6.5 6.5 0 1 1-1.9-4.6" />
      <path d="M16.5 3.5v3.5H13" />
    </svg>
  );
}

export function FetchNewsButton() {
  const [state, formAction, pending] = useActionState(
    () => fetchNewsAction(),
    initialState,
  );

  return (
    <form action={formAction}>
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors duration-150 hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto dark:bg-indigo-500 dark:hover:bg-indigo-400"
      >
        <RefreshIcon spinning={pending} />
        {pending ? "가져오는 중…" : "뉴스 가져오기"}
      </button>
      <Toast toast={state.status === "done" ? state : null} />
    </form>
  );
}
