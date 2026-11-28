"use client";

import { SignInButton, useClerk } from "@clerk/nextjs";
import { useEffect } from "react";

// 로그인하지 않은 사용자에게 보여주는 화면. 접속하자마자 로그인 모달을 연다.
export function SignInGate() {
  const clerk = useClerk();

  useEffect(() => {
    if (clerk.loaded) {
      clerk.openSignIn({ withSignUp: false });
    }
  }, [clerk, clerk.loaded]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-2xl font-semibold">AI 뉴스 수집기</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        로그인한 사용자만 이용할 수 있습니다.
      </p>
      <SignInButton mode="modal" withSignUp={false}>
        <button
          type="button"
          className="rounded-full bg-foreground px-5 py-2.5 font-medium text-background"
        >
          로그인
        </button>
      </SignInButton>
    </main>
  );
}
