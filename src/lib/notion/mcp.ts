import "server-only";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

// 설치된 Notion MCP 서버(@notionhq/notion-mcp-server)를 stdio로 띄운다.
const SERVER_CLI = path.join(
  process.cwd(),
  "node_modules",
  "@notionhq",
  "notion-mcp-server",
  "bin",
  "cli.mjs",
);

export class NotionError extends Error {}

/** Notion MCP 서버를 띄워 연결하고, 작업이 끝나면 항상 종료한다. */
export async function withNotionMcp<T>(fn: (client: Client) => Promise<T>): Promise<T> {
  const token = process.env.NOTION_API_TOKEN;
  if (!token) throw new NotionError("NOTION_API_TOKEN 환경 변수가 없어요.");

  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [SERVER_CLI],
    env: { ...(process.env as Record<string, string>), NOTION_TOKEN: token },
    stderr: "pipe",
  });
  const client = new Client({ name: "ai-news-collector", version: "1.0.0" });

  await client.connect(transport);
  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}

type NotionErrorBody = { object: "error"; status?: number; code?: string; message?: string };

/**
 * Notion MCP 도구를 호출하고 Notion API 응답(JSON)을 돌려준다.
 * Notion이 오류를 돌려주면 NotionError를 던진다.
 */
export async function callNotionTool<T>(
  client: Client,
  name: string,
  args: Record<string, unknown>,
): Promise<T> {
  const result = await client.callTool({ name, arguments: args });
  const content = result.content as { type: string; text?: string }[];
  const text = content.find((c) => c.type === "text")?.text;
  if (!text) throw new NotionError(`${name}: 응답이 비어 있어요.`);

  const data = JSON.parse(text) as T | NotionErrorBody;
  if (result.isError || (data as NotionErrorBody).object === "error") {
    const err = data as NotionErrorBody;
    throw new NotionError(`${name}: ${err.status ?? ""} ${err.code ?? ""} ${err.message ?? text}`.trim());
  }
  return data as T;
}
