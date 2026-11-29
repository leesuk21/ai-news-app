import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// ANTHROPIC_API_KEY(.env.local)를 자동으로 읽는다. 서버에서만 사용한다.
export const anthropic = new Anthropic();

// 비용을 위해 가장 저렴한 Haiku 모델을 쓴다.
export const CLAUDE_MODEL = "claude-haiku-5-5";
