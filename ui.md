# UI 가이드: AI 뉴스 수집기

이 문서는 'AI 뉴스 수집기'의 화면 구성과 스타일 기준을 정리한다. 기능 요구사항은 `PRD.md`를 따르고, 이 문서는 **어떻게 보이고 동작하는지**를 다룬다.

- 스타일: **Tailwind CSS 4** 유틸리티 클래스만 사용한다(별도 CSS 파일·CSS-in-JS 사용 안 함).
- 방향: 깔끔하고 읽기 편한 화면. 장식보다 **여백, 타이포그래피, 정렬**로 위계를 만든다.
- 라이트/다크 모드를 모두 지원한다(`prefers-color-scheme` 기준, `dark:` 변형 사용).

---

## 1. 디자인 원칙

1. **읽기 우선**: 뉴스 제목과 요약이 화면의 주인공이다. 다른 요소(버튼, 메타 정보)는 한 단계 낮은 대비로 둔다.
2. **절제된 색**: 기본은 무채색(zinc 계열). 강조색(indigo)은 주요 동작과 선택 상태에만 쓴다.
3. **일관된 간격**: 4px 단위 스케일(`gap-2`, `gap-3`, `gap-4`, `gap-6`)만 사용한다.
4. **한눈에 상태 파악**: 로딩, 저장됨, 실패 상태가 텍스트와 시각 표시로 함께 드러나야 한다(색만으로 구분하지 않는다).

---

## 2. 디자인 토큰

### 2.1 색상

Tailwind 기본 팔레트를 그대로 쓰고, 역할별로 아래 조합을 고정한다.

| 역할 | 라이트 | 다크 |
|---|---|---|
| 페이지 배경 | `bg-zinc-50` | `dark:bg-zinc-950` |
| 카드/헤더 배경 | `bg-white` | `dark:bg-zinc-900` |
| 테두리 | `border-zinc-200` | `dark:border-zinc-800` |
| 본문 텍스트(제목) | `text-zinc-900` | `dark:text-zinc-100` |
| 보조 텍스트(요약) | `text-zinc-600` | `dark:text-zinc-400` |
| 메타 텍스트(출처·날짜) | `text-zinc-500` | `dark:text-zinc-500` |
| 강조(주요 버튼·선택 상태) | `bg-indigo-600 text-white` | `dark:bg-indigo-500` |
| 강조 텍스트(링크) | `text-indigo-600` | `dark:text-indigo-400` |
| 카테고리 색 | 2.1.1 참고 | 2.1.1 참고 |
| 성공(저장됨) | `text-emerald-700 bg-emerald-50` | `dark:text-emerald-400 dark:bg-emerald-950` |
| 오류 | `text-red-700 bg-red-50` | `dark:text-red-400 dark:bg-red-950` |

> 현재 `globals.css`의 `--background`/`--foreground` 변수는 위 페이지 배경·본문 색과 맞춰 갱신한다.

### 2.1.1 카테고리 색

카테고리마다 고유한 색을 하나씩 주고, **필터 칩과 뉴스 카드 배지가 같은 색**을 쓴다(정의: `src/lib/category-color.ts`).

- 팔레트(순서대로): blue, emerald, amber, rose, violet, teal, orange, fuchsia. 카테고리 ID로 고르므로 이름을 바꾸거나 다른 카테고리를 지워도 색이 유지된다.
- 배지·선택 안 된 칩: `bg-{색}-50 text-{색}-700 dark:bg-{색}-950 dark:text-{색}-300`, 호버 `hover:bg-{색}-100`.
- 선택된 칩: `bg-{색}-700 text-white`(흰 글자 대비 AA 확보를 위해 700 단계).
- '전체' 칩은 기존 강조색(indigo), '미분류'는 무채색(zinc).
- 클래스 이름은 Tailwind가 찾을 수 있도록 문자열 그대로 적는다(`bg-${color}-50` 같은 동적 조합 금지).

### 2.2 타이포그래피

- 글꼴: 이미 `layout.tsx`에 로드된 **Geist Sans**(`font-sans`). 한글은 시스템 한글 글꼴로 대체되므로 `globals.css`의 `body` 글꼴 지정(`Arial…`)은 `var(--font-sans)`로 바꾼다.
- 한글 가독성을 위해 본문에 `break-keep`(단어 단위 줄바꿈)을 적용한다.

| 용도 | 클래스 |
|---|---|
| 페이지 제목 | `text-2xl font-bold tracking-tight` |
| 앱 이름(헤더) | `text-lg font-semibold` |
| 카드 제목 | `text-base font-semibold leading-snug sm:text-lg` |
| 카드 요약 | `text-sm leading-relaxed` |
| 메타 정보·배지 | `text-xs font-medium` |
| 버튼 | `text-sm font-medium` |

### 2.3 모서리·그림자·간격

| 항목 | 값 |
|---|---|
| 카드 | `rounded-xl`, `shadow-sm`, 호버 시 `hover:shadow-md` |
| 버튼 | `rounded-lg` |
| 카테고리 칩·배지 | `rounded-full` |
| 페이지 최대 너비 | `max-w-6xl mx-auto` |
| 페이지 좌우 여백 | `px-4 sm:px-6` |
| 섹션 간 간격 | `gap-6` |
| 카드 내부 여백 | `p-5` |

### 2.4 전환·포커스

- 상태 변화: `transition-colors duration-150` (그림자는 `transition-shadow`).
- 모든 상호작용 요소에 키보드 포커스 표시: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500`.

---

## 3. 화면 구조

로그인 후 메인 화면은 **대시보드** 하나다. 위에서 아래로 다음 순서로 배치한다.

```
┌──────────────────────────────────────────────────────────┐
│ 헤더: AI 뉴스 수집기                          [사용자 메뉴] │
├──────────────────────────────────────────────────────────┤
│ 오늘의 AI 뉴스                              [↻ 뉴스 가져오기] │  ← 페이지 제목 + 주요 동작
│ 기사 24개                                                  │
│                                                          │
│ (전체) (연구 & 논문) (제품 & 출시) (산업 & 비즈니스) … [+ 추가]   │  ← 카테고리 바
│                                                          │
│ ┌────────────┐ ┌────────────┐ ┌────────────┐             │
│ │ 뉴스 카드    │ │ 뉴스 카드    │ │ 뉴스 카드    │             │  ← 카드 그리드
│ └────────────┘ └────────────┘ └────────────┘             │
└──────────────────────────────────────────────────────────┘
```

### 3.1 페이지 레이아웃

```tsx
<div className="min-h-full bg-zinc-50 dark:bg-zinc-950">
  <Header />
  <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
    <PageHeading />    {/* 제목 + 뉴스 가져오기 */}
    <CategoryBar />    {/* 카테고리 + 추가 버튼 */}
    <NewsGrid />       {/* 카드 목록 */}
  </main>
</div>
```

### 3.2 반응형 기준

| 화면 | 카드 열 수 | 비고 |
|---|---|---|
| 모바일 (< 640px) | 1열 | 페이지 제목과 '뉴스 가져오기' 버튼을 세로로 쌓는다 |
| 태블릿 (`sm`, ≥ 640px) | 2열 | |
| 데스크톱 (`lg`, ≥ 1024px) | 3열 | |

---

## 4. 컴포넌트

### 4.1 헤더

- 상단 고정(`sticky top-0 z-10`), 흰 배경에 얇은 하단 테두리. 스크롤 시 내용과 구분되도록 반투명 + 블러.
- 왼쪽: 앱 이름 'AI 뉴스 수집기'. 오른쪽: Clerk `<UserButton />`.

```tsx
<header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/80">
  <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
    <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">AI 뉴스 수집기</span>
    <UserButton />
  </div>
</header>
```

### 4.2 페이지 제목 + '뉴스 가져오기' 버튼

- 제목 아래에 현재 보이는 기사 수를 메타 텍스트로 표시한다.
- '뉴스 가져오기'는 화면의 **유일한 주요(Primary) 버튼**이다.

```tsx
<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
  <div>
    <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">오늘의 AI 뉴스</h1>
    <p className="mt-1 text-sm text-zinc-500">기사 24개</p>
  </div>
  <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400">
    뉴스 가져오기
  </button>
</div>
```

**상태**

| 상태 | 표시 |
|---|---|
| 기본 | 아이콘(새로고침) + '뉴스 가져오기' |
| 수집 중 | `disabled`, 아이콘에 `animate-spin`, 문구 '가져오는 중…', `aria-busy="true"` |
| 완료 | 토스트로 '새 뉴스 N개를 가져왔어요' (0개면 '새 뉴스가 없어요') |
| 일부 실패 | 토스트(오류 스타일)로 실패한 피드·기사 수를 안내, 성공분은 목록에 반영 |

### 4.3 카테고리 바

뉴스 카드 목록 **바로 위**에 놓이며, 카테고리 필터 칩을 가로로 나열하고 **맨 끝에 '카테고리 추가' 버튼**을 둔다.

- 순서: `전체` → 등록된 카테고리(생성순) → `미분류`(해당 기사가 있을 때만) → `+ 추가` 버튼.
- 한 줄 가로 스크롤(`overflow-x-auto`)로 처리하고 스크롤바는 숨긴다. 줄바꿈하지 않아 모바일에서도 높이가 일정하다.
- 선택된 칩은 강조색으로 채우고 `aria-pressed="true"`를 준다.
- 각 칩 옆에 해당 카테고리 기사 수를 작게 표시할 수 있다(선택 사항).

```tsx
<nav aria-label="카테고리" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
  <ul className="flex w-max items-center gap-2">
    {/* 선택된 칩 */}
    <li>
      <button aria-pressed="true" className="rounded-full bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white transition-colors dark:bg-indigo-500">
        전체
      </button>
    </li>
    {/* 선택되지 않은 칩 */}
    <li>
      <button aria-pressed="false" className="rounded-full border border-zinc-200 bg-white px-4 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800">
        연구 & 논문
      </button>
    </li>
    {/* 카테고리 추가 버튼: 항상 맨 끝 */}
    <li>
      <button className="inline-flex items-center gap-1 rounded-full border border-dashed border-zinc-300 px-4 py-1.5 text-sm font-medium text-zinc-500 transition-colors hover:border-indigo-400 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-400 dark:hover:text-indigo-400">
        <span aria-hidden>+</span> 카테고리 추가
      </button>
    </li>
  </ul>
</nav>
```

**카테고리 추가 동작**

- '카테고리 추가'를 누르면 버튼 자리가 **인라인 입력 칩**으로 바뀐다(모달을 띄우지 않는다).
  - 입력창: `rounded-full border border-indigo-400 px-4 py-1.5 text-sm w-36`, 자동 포커스, placeholder '새 카테고리'.
  - `Enter` → 저장, `Esc` 또는 포커스 이탈(빈 값) → 취소.
  - 빈 이름·중복 이름은 저장하지 않고 입력창 아래 `text-xs text-red-600`로 이유를 표시한다.
- 저장되면 새 칩이 '추가' 버튼 바로 앞에 나타난다.

**카테고리 수정·삭제**

- 칩에서 우클릭 또는 길게 누르기 대신, 칩에 마우스를 올리면(모바일은 선택된 칩에) 작은 `⋯` 버튼을 보여 주고 메뉴로 '이름 변경', '삭제'를 제공한다.
- 삭제 시 확인 대화상자: "'{이름}' 카테고리를 삭제할까요? 이 카테고리의 뉴스 N개는 '미분류'로 이동해요."
- `전체`, `미분류`는 수정·삭제할 수 없다.

### 4.4 뉴스 카드

카드 구성(위 → 아래):

1. **상단 메타**: 카테고리 배지 · 출처 · 발행일
2. **제목**(한국어, 최대 2줄)
3. **요약**(한국어, 3문장 이내, 최대 4줄)
4. **하단 동작**: 원문 링크(왼쪽) · '뉴스 저장' 버튼(오른쪽)

```
┌──────────────────────────────────────┐
│ [연구 & 논문]  TechCrunch · 11월 28일    │
│                                      │
│ OpenAI, 차세대 추론 모델 공개…          │
│                                      │
│ 요약 첫 문장. 요약 두 번째 문장.         │
│ 요약 세 번째 문장.                     │
│                                      │
│ 원문 보기 ↗              [뉴스 저장] │
└──────────────────────────────────────┘
```

```tsx
<article className="flex h-full flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-500">
    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">연구 & 논문</span>
    <span>TechCrunch</span>
    <span aria-hidden>·</span>
    <time dateTime="2026-11-28">11월 28일</time>
  </div>

  <h2 className="line-clamp-2 text-base font-semibold leading-snug break-keep text-zinc-900 sm:text-lg dark:text-zinc-100">
    OpenAI, 차세대 추론 모델 공개
  </h2>

  <p className="line-clamp-4 text-sm leading-relaxed break-keep text-zinc-600 dark:text-zinc-400">
    요약 내용…
  </p>

  <div className="mt-auto flex items-center justify-between gap-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
    <a href="…" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
      원문 보기 ↗
    </a>
    <NotionSaveButton />
  </div>
</article>
```

**규칙**

- 그리드: `grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3`. 카드는 `h-full` + 하단 동작 `mt-auto`로 같은 줄의 카드 높이·버튼 위치를 맞춘다.
- 정렬: 발행일 최신순.
- 발행일 표기: 올해는 `11월 28일`, 지난해 이전은 `2025년 11월 28일`. `<time dateTime>`에 ISO 값을 넣는다.
- 카테고리가 없으면(삭제됨) 배지를 무채색으로 '미분류' 표시: `bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400`.
- 원문 링크는 새 탭으로 연다.

### 4.5 '뉴스 저장' 버튼

카드 안의 보조(Secondary) 버튼. 주요 버튼보다 눈에 덜 띄게 한다.

| 상태 | 표시 | 클래스 |
|---|---|---|
| 기본 | '뉴스 저장' | `rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800` |
| 저장 중 | 스피너 + '저장 중…', `disabled` | 기본 + `opacity-60 cursor-wait` |
| 저장됨 | 체크 아이콘 + '저장됨', `disabled` | `rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400` |
| 실패 | 기본 상태로 되돌리고 토스트로 오류 안내 | — |

### 4.6 토스트(알림)

- 화면 하단 중앙(모바일) / 오른쪽 아래(데스크톱)에 3~4초간 표시 후 사라진다.
- `role="status"`(성공) / `role="alert"`(오류)로 스크린 리더에 알린다.
- 기본: `rounded-lg bg-zinc-900 px-4 py-3 text-sm text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900`
- 오류: 왼쪽에 빨간 강조선 `border-l-4 border-red-500`를 더한다.

### 4.7 빈 상태·로딩 상태

**빈 상태** (기사가 하나도 없을 때)

```tsx
<div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-zinc-300 px-6 py-16 text-center dark:border-zinc-700">
  <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100">아직 수집한 뉴스가 없어요</p>
  <p className="text-sm text-zinc-500">'뉴스 가져오기'를 눌러 최신 AI 뉴스를 받아 보세요.</p>
</div>
```

- 선택한 카테고리에 기사가 없을 때는 '이 카테고리에는 아직 뉴스가 없어요'로 문구만 바꾼다.

**로딩 상태** (첫 진입 시 목록 불러오는 동안)

- 카드와 같은 크기의 스켈레톤 카드 6개를 그리드로 표시한다.
- 스켈레톤 블록: `animate-pulse rounded bg-zinc-200 dark:bg-zinc-800` (제목 2줄, 요약 3줄 높이).

---

## 5. 접근성

- 텍스트 대비는 WCAG AA(4.5:1) 이상. 메타 텍스트에 `zinc-400`보다 옅은 색을 쓰지 않는다(라이트 기준).
- 모든 버튼은 `<button>`, 링크는 `<a>`를 쓴다. 아이콘만 있는 버튼(`⋯`)에는 `aria-label`을 단다.
- 카테고리 필터 칩은 `aria-pressed`로 선택 상태를 알린다.
- 터치 대상은 최소 36px 높이를 확보한다(`py-1.5` + `text-sm` 기준 충족).
- `prefers-reduced-motion` 사용자를 위해 스피너 외 애니메이션에 `motion-safe:`를 붙인다.

---

## 6. 문구(UX 라이팅)

- 존댓말 해요체로 짧게 쓴다: '저장했어요', '새 뉴스가 없어요'.
- 버튼은 동작을 명확히: '뉴스 가져오기', '뉴스 저장', '카테고리 추가'.
- 오류는 원인과 다음 행동을 함께: 'The Verge 피드를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'
