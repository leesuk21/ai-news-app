"use client";

import { useState } from "react";
import { CATEGORY_NAME_MAX } from "@/lib/category-name";

/**
 * 칩 자리에 들어가는 인라인 입력창.
 * Enter → 저장, Esc → 취소, 포커스 이탈 시 값이 비었거나 그대로면 취소.
 */
export function CategoryNameInput({
  initialValue = "",
  label,
  pending,
  onSubmit,
  onCancel,
  onChange,
}: {
  initialValue?: string;
  label: string;
  pending: boolean;
  onSubmit: (value: string) => void;
  onCancel: () => void;
  onChange?: () => void;
}) {
  const [value, setValue] = useState(initialValue);

  return (
    <input
      autoFocus
      type="text"
      value={value}
      maxLength={CATEGORY_NAME_MAX}
      placeholder="새 카테고리"
      aria-label={label}
      disabled={pending}
      onChange={(e) => {
        setValue(e.target.value);
        onChange?.();
      }}
      onFocus={(e) => e.currentTarget.select()}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return; // 한글 조합 중 Enter는 무시
        if (e.key === "Enter") {
          e.preventDefault();
          onSubmit(value);
        } else if (e.key === "Escape") {
          e.preventDefault();
          onCancel();
        }
      }}
      onBlur={() => {
        if (pending) return;
        const trimmed = value.trim();
        if (!trimmed || trimmed === initialValue.trim()) onCancel();
      }}
      className="w-36 rounded-full border border-indigo-400 bg-white px-4 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-60 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
    />
  );
}
