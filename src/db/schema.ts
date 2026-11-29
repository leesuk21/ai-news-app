import {
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

// 모든 데이터는 Clerk 사용자 ID(userId) 기준으로 사용자별로 나눈다.

const createdAt = timestamp("created_at", { withTimezone: true })
  .notNull()
  .defaultNow();

const updatedAt = timestamp("updated_at", { withTimezone: true })
  .notNull()
  .defaultNow()
  .$onUpdate(() => new Date());

export const categories = pgTable(
  "categories",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id").notNull(),
    name: text("name").notNull(),
    createdAt,
    updatedAt,
  },
  (table) => [unique("categories_user_id_name_unique").on(table.userId, table.name)],
);

export const articles = pgTable(
  "articles",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id").notNull(),
    source: text("source", { enum: ["TechCrunch", "The Verge"] }).notNull(),
    originalTitle: text("original_title").notNull(),
    originalUrl: text("original_url").notNull(),
    // RSS 원문 설명(HTML 제거). Claude 요약의 원재료로 쓴다.
    description: text("description"),
    // Claude로 처리하기 전에는 null. null인 기사만 Claude에 보낸다.
    titleKo: text("title_ko"),
    summaryKo: text("summary_ko"),
    // 카테고리가 삭제되면 null(미분류)이 된다.
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),
    // Notion에 저장하지 않았으면 null
    notionPageId: text("notion_page_id"),
    createdAt,
  },
  (table) => [
    // 같은 사용자가 같은 원문 URL을 다시 수집하지 않는다.
    unique("articles_user_id_original_url_unique").on(
      table.userId,
      table.originalUrl,
    ),
    index("articles_user_id_published_at_idx").on(
      table.userId,
      table.publishedAt,
    ),
    index("articles_category_id_idx").on(table.categoryId),
  ],
);

export const settings = pgTable(
  "settings",
  {
    userId: text("user_id").notNull(),
    key: text("key").notNull(),
    value: text("value").notNull(),
    updatedAt,
  },
  (table) => [primaryKey({ columns: [table.userId, table.key] })],
);

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
export type Setting = typeof settings.$inferSelect;
export type NewSetting = typeof settings.$inferInsert;
