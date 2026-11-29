# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## 소통

- 사용자와는 **항상 한국어로** 소통한다.
- 사용자가 지시하기 전에는 앱 코드를 작성하거나 실행(`npm run dev` 등)하지 않는다.

## 프로젝트 상태

`PRD.md`가 요구사항의 기준 문서다. 현재는 `create-next-app` 초기 상태이고, 아래 의존성만 설치되어 있다(앱 코드 미작성). 기능을 구현하기 전에 `PRD.md`를 먼저 읽는다.

UI 작업(화면·컴포넌트·스타일)을 할 때는 아래 UI 가이드의 디자인 토큰, 레이아웃, 컴포넌트 규칙을 따른다.

@ui.md

## 명령어

```bash
npm run dev      # 개발 서버 (http://localhost:3000)
npm run build    # 프로덕션 빌드
npm run lint     # ESLint (eslint.config.mjs, next core-web-vitals + typescript)
npx drizzle-kit generate | migrate | push | studio   # DB 스키마/마이그레이션 (drizzle.config.ts 작성 후)
```

테스트 프레임워크는 아직 설정되어 있지 않다.

## Next.js 16 주의사항

- Next.js 16.4 / React 19.3 — 학습 데이터와 API가 다를 수 있으므로, 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 해당 가이드를 확인한다(`AGENTS.md` 참고).
- `next.config.ts`에 `cacheComponents: true`, `partialPrefetching: true`가 켜져 있다. 데이터 페칭·캐싱·동적 렌더링 방식이 이 설정의 영향을 받는다.
- Tailwind CSS 4는 `@tailwindcss/turbopack` 로더로 처리된다(`next.config.ts`의 turbopack rules).
- App Router, `src/` 디렉터리, import 별칭 `@/*` → `./src/*`.

## 아키텍처 (계획)

- **인증 (`@clerk/nextjs`)**: 모든 페이지·API는 로그인 필수.
- **DB (Neon + `drizzle-orm`, `@neondatabase/serverless`)**: `categories`, `articles`, `settings` 테이블(스키마는 `src/db/schema.ts`). 모든 데이터는 Clerk `userId` 기준으로 사용자별로 나눈다. `(userId, originalUrl)`로 중복 수집을 막고, `settings`는 `(userId, key)`로 저장한다(앱이 만든 Notion 데이터베이스 ID 등).
- **뉴스 수집 흐름**: '뉴스 가져오기' 클릭 → `rss-parser`로 TechCrunch·The Verge AI 피드 수집 → 두 피드를 합쳐 아직 저장되지 않은 최신 기사 **3개**만 선택 → Claude API(`@anthropic-ai/sdk`)로 제목 번역, **3문장 이내** 한국어 요약, 현재 카테고리 목록 중 하나로 분류 → DB 저장. 이미 처리한 기사는 Claude에 다시 보내지 않는다.
- **Notion 저장**: `@notionhq/notion-mcp-server`를 서버 측에서 띄우고 `@modelcontextprotocol/sdk` 클라이언트로 연결한다(Notion 내부 통합 토큰 사용). 첫 저장 때 통합에 공유된 상위 페이지 아래에 사용자마다 'AI 뉴스' 데이터베이스를 **앱이 자동 생성**하고, 그 ID를 해당 사용자의 `settings`에 저장해 재사용한다. 데이터베이스가 삭제되었으면 다시 만든다. 저장 후 `articles.notionPageId`로 '저장됨'을 표시한다.
- **비밀값**: Clerk 키, Neon 접속 URL, Claude API 키, Notion 토큰과 상위 페이지 ID는 `.env.local`의 서버 전용 환경 변수로만 다룬다.

## 환경 참고

- Windows + OneDrive 경로(`桌面`, 비ASCII 문자 포함)에서 작업한다.
- npm 11의 allow-scripts 정책 때문에 `esbuild` postinstall이 실행되지 않았지만, `drizzle-kit`과 `esbuild`가 정상 동작하는 것을 확인했다.
