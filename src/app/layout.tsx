import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider, Show, UserButton } from "@clerk/nextjs";
import { Suspense } from "react";
import { SignInGate } from "@/components/sign-in-gate";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI 뉴스 수집기",
  description: "AI 뉴스를 수집해 한국어로 요약하고 Notion에 저장합니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ClerkProvider>
          {/* Show는 요청마다 인증 정보를 읽으므로 Suspense 안에 둔다 (cacheComponents). */}
          <Suspense fallback={null}>
            <Show when="signed-in" fallback={<SignInGate />}>
              <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/80">
                <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
                  <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                    AI 뉴스 수집기
                  </span>
                  <UserButton />
                </div>
              </header>
              {children}
            </Show>
          </Suspense>
        </ClerkProvider>
      </body>
    </html>
  );
}
