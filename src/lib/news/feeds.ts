import type { Article } from "@/db/schema";

export type NewsSource = Article["source"];

export type Feed = { source: NewsSource; url: string };

export const FEEDS: Feed[] = [
  {
    source: "TechCrunch",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/",
  },
  {
    source: "The Verge",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
  },
];
