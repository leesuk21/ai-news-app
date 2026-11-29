"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  createCategoryAction,
  deleteCategoryAction,
  renameCategoryAction,
} from "@/app/dashboard/category-actions";
import { Toast, type ToastMessage } from "@/components/toast";
import { categoryColor, UNCATEGORIZED_COLOR, type CategoryColor } from "@/lib/category-color";
import { categoryNameError, normalizeCategoryName } from "@/lib/category-name";
import { CategoryNameInput } from "./category-name-input";
import { DeleteCategoryDialog, type DeleteTarget } from "./delete-category-dialog";

export type CategoryFilter = "all" | "uncategorized" | number;

export type CategoryItem = { id: number; name: string; count: number };

type Mode = { type: "idle" } | { type: "adding" } | { type: "renaming"; id: number };

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";
const baseChip = `inline-flex items-center rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${focusRing}`;
const activeChip = "bg-indigo-600 text-white dark:bg-indigo-500";
const inactiveChip =
  "border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800";
const menuItem = `block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors duration-150 ${focusRing}`;

function Chip({
  href,
  active,
  color,
  children,
}: {
  href: string;
  active: boolean;
  /** 없으면 '전체' 칩처럼 기본 강조색(indigo)·무채색을 쓴다. */
  color?: CategoryColor;
  children: string;
}) {
  const colorClass = color
    ? active
      ? color.solid
      : `${color.soft} ${color.softHover}`
    : active
      ? activeChip
      : inactiveChip;

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`${baseChip} ${colorClass}`}
    >
      {children}
    </Link>
  );
}

export function CategoryBar({
  categories,
  selected,
  showUncategorized,
}: {
  categories: CategoryItem[];
  selected: CategoryFilter;
  showUncategorized: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>({ type: "idle" });
  const [inputError, setInputError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const addButtonRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<"add" | "menu" | null>(null);

  const selectedCategory =
    typeof selected === "number" ? categories.find((c) => c.id === selected) : undefined;

  // 입력을 마치면 원래 버튼으로 포커스를 돌려준다.
  useEffect(() => {
    if (mode.type !== "idle" || !restoreFocusRef.current) return;
    const target = restoreFocusRef.current === "add" ? addButtonRef : menuButtonRef;
    restoreFocusRef.current = null;
    target.current?.focus();
  }, [mode]);

  // 가로 스크롤·페이지 스크롤 때 메뉴가 칩에서 떨어져 보이지 않게 닫는다.
  useEffect(() => {
    const hide = () => {
      const menu = menuRef.current;
      if (menu?.matches(":popover-open")) menu.hidePopover();
    };
    window.addEventListener("scroll", hide, { capture: true, passive: true });
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, { capture: true });
      window.removeEventListener("resize", hide);
    };
  }, []);

  function showToast(tone: ToastMessage["tone"], message: string) {
    setToast({ id: Date.now(), tone, message });
  }

  function finishEditing(focus: "add" | "menu") {
    restoreFocusRef.current = focus;
    setInputError(null);
    setMode({ type: "idle" });
  }

  /** 클라이언트에서 먼저 확인해 서버 왕복 없이 이유를 보여 준다. */
  function localError(name: string, exceptId?: number) {
    const error = categoryNameError(name);
    if (error) return error;
    if (categories.some((c) => c.name === name && c.id !== exceptId)) {
      return "이미 있는 카테고리예요.";
    }
    return null;
  }

  function handleCreate(raw: string) {
    const name = normalizeCategoryName(raw);
    const error = localError(name);
    if (error) return setInputError(error);

    startTransition(async () => {
      const result = await createCategoryAction(name);
      if (result.ok) finishEditing("add");
      else setInputError(result.error);
    });
  }

  function handleRename(id: number, raw: string) {
    const name = normalizeCategoryName(raw);
    if (name === categories.find((c) => c.id === id)?.name) return finishEditing("menu");
    const error = localError(name, id);
    if (error) return setInputError(error);

    startTransition(async () => {
      const result = await renameCategoryAction(id, name);
      if (result.ok) finishEditing("menu");
      else setInputError(result.error);
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;

    startTransition(async () => {
      const result = await deleteCategoryAction(target.id);
      if (!result.ok) {
        showToast("error", result.error);
        return;
      }
      setDeleteTarget(null);
      showToast("success", `'${target.name}' 카테고리를 삭제했어요.`);
      // 보고 있던 카테고리를 지웠으면 '전체'로 돌아간다.
      if (selected === target.id) router.replace("/dashboard");
    });
  }

  function positionMenu() {
    const button = menuButtonRef.current;
    const menu = menuRef.current;
    if (!button || !menu) return;
    const rect = button.getBoundingClientRect();
    menu.style.top = `${rect.bottom + 4}px`;
    menu.style.left = `${Math.min(rect.left, window.innerWidth - 160)}px`;
  }

  function openFromMenu(action: () => void) {
    menuRef.current?.hidePopover();
    action();
  }

  return (
    <div className="flex flex-col gap-2">
      <nav
        aria-label="카테고리"
        className="-mx-4 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:px-0"
      >
        <ul className="flex w-max items-center gap-2">
          <li>
            <Chip href="/dashboard" active={selected === "all"}>
              전체
            </Chip>
          </li>

          {categories.map((category) => {
            const active = selected === category.id;

            if (mode.type === "renaming" && mode.id === category.id) {
              return (
                <li key={category.id}>
                  <CategoryNameInput
                    initialValue={category.name}
                    label={`'${category.name}' 새 이름`}
                    pending={pending}
                    onSubmit={(value) => handleRename(category.id, value)}
                    onCancel={() => finishEditing("menu")}
                    onChange={() => setInputError(null)}
                  />
                </li>
              );
            }

            return (
              <li key={category.id} className="flex items-center gap-1">
                <Chip
                  href={`/dashboard?category=${category.id}`}
                  active={active}
                  color={categoryColor(category.id)}
                >
                  {category.name}
                </Chip>
                {/* 수정·삭제 메뉴는 선택된 칩에만 보여 준다(모바일 포함 같은 동작). */}
                {active && (
                  <button
                    ref={menuButtonRef}
                    type="button"
                    popoverTarget="category-menu"
                    onClick={positionMenu}
                    aria-label={`'${category.name}' 카테고리 메뉴`}
                    className={`inline-flex size-9 items-center justify-center rounded-full text-zinc-500 transition-colors duration-150 hover:bg-zinc-200 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-300 ${focusRing}`}
                  >
                    <span aria-hidden className="text-base leading-none">
                      ⋯
                    </span>
                  </button>
                )}
              </li>
            );
          })}

          {showUncategorized && (
            <li>
              <Chip
                href="/dashboard?category=uncategorized"
                active={selected === "uncategorized"}
                color={UNCATEGORIZED_COLOR}
              >
                미분류
              </Chip>
            </li>
          )}

          <li>
            {mode.type === "adding" ? (
              <CategoryNameInput
                label="새 카테고리 이름"
                pending={pending}
                onSubmit={handleCreate}
                onCancel={() => finishEditing("add")}
                onChange={() => setInputError(null)}
              />
            ) : (
              <button
                ref={addButtonRef}
                type="button"
                onClick={() => {
                  setInputError(null);
                  setMode({ type: "adding" });
                }}
                className={`inline-flex items-center gap-1 rounded-full border border-dashed border-zinc-300 px-4 py-1.5 text-sm font-medium whitespace-nowrap text-zinc-500 transition-colors duration-150 hover:border-indigo-400 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-400 dark:hover:text-indigo-400 ${focusRing}`}
              >
                <span aria-hidden>+</span> 카테고리 추가
              </button>
            )}
          </li>
        </ul>
      </nav>

      {mode.type !== "idle" && inputError && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {inputError}
        </p>
      )}

      {/* ⋯ 메뉴: popover로 띄워 가로 스크롤 영역에 잘리지 않게 한다. */}
      <div
        ref={menuRef}
        id="category-menu"
        popover="auto"
        className="inset-auto m-0 w-40 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-800 dark:bg-zinc-900"
      >
        {selectedCategory && (
          <>
            <button
              type="button"
              onClick={() =>
                openFromMenu(() => {
                  setInputError(null);
                  setMode({ type: "renaming", id: selectedCategory.id });
                })
              }
              className={`${menuItem} text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800`}
            >
              이름 변경
            </button>
            <button
              type="button"
              onClick={() =>
                openFromMenu(() => {
                  setMode({ type: "idle" });
                  setDeleteTarget(selectedCategory);
                })
              }
              className={`${menuItem} text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950`}
            >
              삭제
            </button>
          </>
        )}
      </div>

      <DeleteCategoryDialog
        target={deleteTarget}
        pending={pending}
        onConfirm={handleDelete}
        onClose={() => {
          if (!pending) setDeleteTarget(null);
        }}
      />

      <Toast toast={toast} />
    </div>
  );
}
