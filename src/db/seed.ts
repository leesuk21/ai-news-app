// 개발용 예제 데이터 시드 스크립트
// 실행: npm run db:seed
// 여러 번 실행해도 안전하다(이미 있는 카테고리·기사는 건너뛴다).
// 기사 내용·회사·URL은 모두 가상의 예제다.

import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { and, eq, inArray } from "drizzle-orm";
import { articles, categories, type NewArticle } from "./schema";

config({ path: ".env.local", quiet: true });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL 환경 변수가 설정되지 않았습니다.");
}

const db = drizzle({ client: neon(databaseUrl) });

// 로그인한 사용자 화면에서 보려면 SEED_USER_ID에 본인의 Clerk 사용자 ID를 넣는다.
const userId = process.env.SEED_USER_ID ?? "user_sample_001";

const categoryNames = ["모델·연구", "제품·서비스", "산업·투자", "정책·규제"] as const;
type CategoryName = (typeof categoryNames)[number];

const sampleArticles: (Omit<NewArticle, "userId" | "categoryId"> & {
  category: CategoryName;
})[] = [
  {
    source: "TechCrunch",
    originalTitle:
      "Lumora Labs unveils open-weight reasoning model that rivals closed systems on math benchmarks",
    originalUrl:
      "https://techcrunch.com/2026/11/27/lumora-labs-open-weight-reasoning-model/",
    titleKo:
      "루모라 랩스, 수학 벤치마크에서 비공개 모델에 맞먹는 오픈 웨이트 추론 모델 공개",
    summaryKo:
      "스타트업 루모라 랩스가 누구나 내려받아 쓸 수 있는 오픈 웨이트 추론 모델을 공개했다. 이 모델은 주요 수학·코딩 벤치마크에서 상용 비공개 모델과 비슷한 점수를 기록했다. 회사는 연구 목적뿐 아니라 상업적 사용도 허용하는 라이선스를 적용했다고 밝혔다.",
    category: "모델·연구",
    publishedAt: new Date("2026-11-27T14:30:00Z"),
  },
  {
    source: "The Verge",
    originalTitle:
      "Brightwave's new AI glasses can translate conversations in real time",
    originalUrl:
      "https://www.theverge.com/2026/11/27/brightwave-ai-glasses-real-time-translation",
    titleKo: "브라이트웨이브의 새 AI 안경, 대화를 실시간으로 번역한다",
    summaryKo:
      "브라이트웨이브가 상대방의 말을 실시간으로 번역해 렌즈에 자막으로 띄워 주는 AI 안경을 발표했다. 번역은 대부분 기기 안에서 처리되어 인터넷 연결 없이도 쓸 수 있다. 가격은 499달러이며 다음 달 미국에서 먼저 출시된다.",
    category: "제품·서비스",
    publishedAt: new Date("2026-11-27T09:15:00Z"),
  },
  {
    source: "TechCrunch",
    originalTitle:
      "AI agent startup Tasklane raises $120M Series B to automate back-office work",
    originalUrl:
      "https://techcrunch.com/2026/11/26/tasklane-raises-120m-series-b/",
    titleKo:
      "AI 에이전트 스타트업 태스크레인, 백오피스 업무 자동화로 1억 2천만 달러 시리즈 B 유치",
    summaryKo:
      "회계·인사 같은 반복 업무를 처리하는 AI 에이전트를 만드는 태스크레인이 1억 2천만 달러 규모의 시리즈 B 투자를 받았다. 회사는 이 자금으로 엔지니어 채용을 늘리고 유럽 시장에 진출할 계획이다.",
    category: "산업·투자",
    publishedAt: new Date("2026-11-26T18:45:00Z"),
  },
  {
    source: "The Verge",
    originalTitle:
      "EU regulators open inquiry into how chatbots label AI-generated images",
    originalUrl:
      "https://www.theverge.com/2026/11/26/eu-inquiry-ai-generated-image-labels",
    titleKo: "EU 규제 당국, 챗봇의 AI 생성 이미지 표시 방식 조사 착수",
    summaryKo:
      "EU 규제 당국이 주요 챗봇 서비스가 AI로 만든 이미지를 제대로 표시하고 있는지 조사를 시작했다. 당국은 워터마크와 안내 문구가 이용자에게 충분히 보이는지를 중점적으로 살펴볼 예정이다. 위반이 확인되면 AI 법에 따라 과징금이 부과될 수 있다.",
    category: "정책·규제",
    publishedAt: new Date("2026-11-26T11:20:00Z"),
  },
  {
    source: "TechCrunch",
    originalTitle:
      "Researchers show small language models can match larger ones with better training data",
    originalUrl:
      "https://techcrunch.com/2026/11/25/small-language-models-better-training-data/",
    titleKo:
      "연구진, 학습 데이터만 개선해도 소형 언어 모델이 대형 모델에 필적함을 입증",
    summaryKo:
      "한 대학 연구팀이 엄선한 고품질 데이터로 학습한 소형 언어 모델이 열 배 큰 모델과 비슷한 성능을 낸다는 연구 결과를 발표했다. 연구진은 모델 크기보다 데이터 품질이 더 중요할 수 있다고 강조했다. 이 방식을 쓰면 AI 운영 비용을 크게 줄일 수 있을 것으로 기대된다.",
    category: "모델·연구",
    publishedAt: new Date("2026-11-25T16:00:00Z"),
  },
];

async function main() {
  const insertedCategories = await db
    .insert(categories)
    .values(categoryNames.map((name) => ({ userId, name })))
    .onConflictDoNothing()
    .returning({ id: categories.id });

  // 이미 있던 카테고리도 포함해 이름 → ID 매핑을 만든다.
  const categoryRows = await db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .where(
      and(
        eq(categories.userId, userId),
        inArray(categories.name, [...categoryNames]),
      ),
    );
  const categoryIdByName = new Map(categoryRows.map((c) => [c.name, c.id]));

  const insertedArticles = await db
    .insert(articles)
    .values(
      sampleArticles.map(({ category, ...article }) => ({
        ...article,
        userId,
        categoryId: categoryIdByName.get(category) ?? null,
      })),
    )
    .onConflictDoNothing()
    .returning({ id: articles.id });

  console.log(`userId: ${userId}`);
  console.log(
    `카테고리 ${insertedCategories.length}개, 기사 ${insertedArticles.length}개를 새로 추가했습니다.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
