"use client";

import { useEffect, useRef } from "react";

export type DeleteTarget = { id: number; name: string; count: number };

/** 카테고리 삭제 확인 대화상자 (네이티브 <dialog>, Esc로 닫힘) */
export function DeleteCategoryDialog({
  target,
  pending,
  onConfirm,
  onClose,
}: {
  target: DeleteTarget | null;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (target && !dialog.open) dialog.showModal();
    if (!target && dialog.open) dialog.close();
  }, [target]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="delete-category-title"
      onClose={onClose}
      onCancel={(e) => {
        if (pending) e.preventDefault();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-zinc-200 bg-white p-5 text-zinc-900 shadow-lg backdrop:bg-zinc-950/40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
    >
      {target && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h2 id="delete-category-title" className="text-base font-semibold break-keep">
              &apos;{target.name}&apos; 카테고리를 삭제할까요?
            </h2>
            <p className="text-sm leading-relaxed break-keep text-zinc-600 dark:text-zinc-400">
              {target.count > 0
                ? `이 카테고리의 뉴스 ${target.count}개는 '미분류'로 이동해요.`
                : "이 카테고리에는 뉴스가 없어요."}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors duration-150 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              취소
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={pending}
              aria-busy={pending}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-wait disabled:opacity-60 dark:bg-red-500 dark:hover:bg-red-400"
            >
              {pending ? "삭제 중…" : "삭제"}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
