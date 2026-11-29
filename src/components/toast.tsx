"use client";

import { useEffect, useState } from "react";

const DURATION_MS = 4000;

export type ToastMessage = { id: number; tone: "success" | "error"; message: string };

/** 같은 id의 메시지는 한 번만 보여 주고 4초 뒤에 사라진다. */
export function Toast({ toast }: { toast: ToastMessage | null }) {
  const [hiddenId, setHiddenId] = useState<number | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setHiddenId(toast.id), DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast || hiddenId === toast.id) return null;

  const isError = toast.tone === "error";

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-20 flex justify-center sm:inset-x-auto sm:right-6 sm:bottom-6 sm:justify-end">
      <div
        role={isError ? "alert" : "status"}
        className={`pointer-events-auto max-w-sm rounded-lg bg-zinc-900 px-4 py-3 text-sm break-keep text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900 ${isError ? "border-l-4 border-red-500" : ""}`}
      >
        {toast.message}
      </div>
    </div>
  );
}
