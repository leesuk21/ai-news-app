# AI 뉴스 수집기 (AI News Collector)

해외 AI 뉴스를 RSS로 가져와 Claude가 **한국어로 번역·요약하고 카테고리별로 분류**해 카드 형태로 보여 주는 웹 앱입니다. 마음에 드는 뉴스는 버튼 한 번으로 Notion에 저장할 수 있습니다.

> 혼자 쓰는 1인 서비스로 설계했습니다. 자세한 요구사항은 [`PRD.md`](./PRD.md), 화면·스타일 기준은 [`ui.md`](./ui.md)를 참고하세요.

## 주요 기능

- **로그인 필수**: Clerk로 로그인한 사용자만 쓸 수 있고, 데이터는 사용자마다 따로 저장됩니다.
- **뉴스 가져오기**: 버튼을 누르면 TechCrunch AI와 The Verge AI 피드에서 아직 저장하지 않은 최신 기사를 **최대 3개** 가져옵니다(같은 원문 URL은 다시 가져오지 않음).
- **AI 번역·요약·분류**: Claude API(`claude-haiku-5-5`)로 제목을 번역하고, 내용을 3문장 이내로 요약하고, 등록된 카테고리 중 하나로 분류합니다.
- **카테고리 관리**: 카테고리를 추가·이름 변경·삭제하고 칩으로 필터링할 수 있습니다. 삭제한 카테고리의 기사는 '미분류'로 이동합니다.
- **Notion 저장**: Notion MCP 서버를 통해 기사를 Notion 데이터베이스에 행으로 추가하고 카드에 '저장됨'으로 표시합니다.
- **라이트/다크 모드**: 시스템 설정을 따릅니다.

## 기술 스택

| 영역 | 기술 |
|---|---|
| 프레임워크 | Next.js 16 (App Router), React 19, TypeScript |
| 스타일 | Tailwind CSS 4 |
| 인증 | Clerk (`@clerk/nextjs`) |
| 데이터베이스 | Neon (서버리스 PostgreSQL) + Drizzle ORM |
| AI | Claude API (`@anthropic-ai/sdk`) |
| Notion 연동 | `@notionhq/notion-mcp-server` + `@modelcontextprotocol/sdk` |
| 뉴스 수집 | `rss-parser` |

## 시작하기

### 1. 준비물

- Node.js 20 이상
- [Clerk](https://dashboard.clerk.com) 애플리케이션
- [Neon](https://neon.tech) PostgreSQL 데이터베이스
- [Claude API](https://console.anthropic.com) 키
- Notion 내부 통합(Integration) 토큰과, 통합에 공유한 Notion 데이터베이스

### 2. 설치

```bash
git clone https://github.com/leesuk21/ai-news-app.git
cd ai-news-app
npm install
```

### 3. 환경 변수

프로젝트 루트에 `.env.local` 파일을 만들고 아래 값을 채웁니다. 이 파일은 Git에 올라가지 않습니다.

```bash
# Clerk (https://dashboard.clerk.com → API Keys)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=

# Neon (PostgreSQL 접속 URL)
DATABASE_URL=

# Claude API
ANTHROPIC_API_KEY=

# Notion (내부 통합 토큰, 기사를 저장할 데이터베이스 ID)
NOTION_API_TOKEN=
NOTION_DATABASE_ID=
```

Notion 데이터베이스에는 다음 속성이 있어야 합니다.

| 속성 | 유형 |
|---|---|
| 제목 | 제목(title) |
| 요약 | 텍스트(rich_text) |
| 카테고리 | 선택(select) |
| 날짜 | 날짜(date) |
| 출처 | URL |

### 4. 데이터베이스 준비

```bash
npx drizzle-kit migrate   # drizzle/ 폴더의 마이그레이션 적용
npm run db:seed           # (선택) 예제 데이터 넣기 — SEED_USER_ID 환경 변수 필요
```

### 5. 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 열고 로그인하면 대시보드가 나타납니다.

## 명령어

| 명령어 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 |
| `npm run start` | 빌드한 앱 실행 |
| `npm run lint` | ESLint 검사 |
| `npm run db:seed` | 예제 데이터 넣기 |
| `npx drizzle-kit generate` | 스키마 변경으로 마이그레이션 생성 |
| `npx drizzle-kit migrate` | 마이그레이션 적용 |
| `npx drizzle-kit studio` | DB 브라우저 열기 |

## 프로젝트 구조

```
src/
├── app/
│   ├── dashboard/        # 대시보드 페이지와 서버 액션(뉴스 수집·카테고리·Notion 저장)
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── dashboard/        # 카테고리 바, 뉴스 카드, 저장 버튼, 페이지네이션 등
│   ├── sign-in-gate.tsx
│   └── toast.tsx
├── db/
│   ├── schema.ts         # categories · articles · settings 테이블
│   ├── index.ts
│   └── seed.ts
├── lib/
│   ├── ai/claude.ts      # 번역·요약·분류 호출
│   ├── news/             # RSS 피드 목록, 수집·처리 로직
│   ├── notion/           # Notion MCP 연결, 기사 저장
│   └── category-*.ts     # 카테고리 색·이름 규칙
└── proxy.ts              # Clerk 미들웨어
drizzle/                  # SQL 마이그레이션
```

## 뉴스 수집 흐름

1. '뉴스 가져오기' 클릭
2. 두 RSS 피드를 수집해 합친 뒤, 아직 저장하지 않은 기사 중 최신 3개를 고름
3. 기사마다 Claude로 제목 번역, 3문장 이내 요약, 카테고리 분류
4. 결과를 DB에 저장(이미 처리한 기사는 Claude에 다시 보내지 않음)
5. 완료되면 새로 가져온 기사 수를 알림으로 보여 줌. 일부 피드·기사가 실패해도 나머지는 저장
