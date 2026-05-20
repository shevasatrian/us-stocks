import OpenAI from "openai";
import { SYSTEM_PROMPT_FRAMEWORK } from "@/lib/ai/prompt";
import { recommendStockTool } from "@/lib/ai/tools";
import { buildContextParts } from "./context";
import { createSseResponse } from "./sse";
import { summarizePicks, type ChatProvider, type StreamArgs } from "./types";

let _client: OpenAI | null = null;
function getClient(): OpenAI {
  if (_client) return _client;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY missing. Set it in .env.local (or use AI_PROVIDER=anthropic).");
  }
  _client = new OpenAI({
    apiKey,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
  });
  return _client;
}

function modelName(): string {
  return process.env.OPENAI_MODEL || "gpt-4o";
}

export function openaiProvider(): ChatProvider {
  return {
    name: "openai",
    stream(args: StreamArgs): Promise<Response> {
      return Promise.resolve(buildResponse(args));
    },
  };
}

function buildResponse(args: StreamArgs): Response {
  return createSseResponse(async (emit) => {
    const { combinedUserText } = buildContextParts(args);
    const client = getClient();
    const model = modelName();
    emit("meta", { provider: "openai", model });
    emit("picks", { items: summarizePicks(args.picks) });

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: SYSTEM_PROMPT_FRAMEWORK },
      ...args.history.map<OpenAI.Chat.Completions.ChatCompletionMessageParam>((m) => ({
        role: m.role,
        content: m.content,
      })),
      { role: "user", content: combinedUserText },
    ];

    const stream = await client.chat.completions.create({
      model,
      stream: true,
      messages,
      tools: [
        {
          type: "function",
          function: {
            name: recommendStockTool.name,
            description: recommendStockTool.description,
            parameters: recommendStockTool.input_schema as Record<string, unknown>,
          },
        },
      ],
      tool_choice: "auto",
    });

    // Track which neutral-block indices we've already opened.
    // We assign:
    //  - text block at neutral index 0 (if assistant emits any content)
    //  - each tool call's openai-side `index` becomes neutral index (1 + openaiIdx)
    let textOpened = false;
    const toolOpened = new Set<number>();

    for await (const chunk of stream) {
      const choice = chunk.choices?.[0];
      if (!choice) continue;
      const delta = choice.delta ?? {};

      if (typeof delta.content === "string" && delta.content.length > 0) {
        if (!textOpened) {
          emit("text_start", { index: 0 });
          textOpened = true;
        }
        emit("text", { index: 0, text: delta.content });
      }

      if (Array.isArray(delta.tool_calls)) {
        for (const tc of delta.tool_calls) {
          if (typeof tc.index !== "number") continue;
          const neutralIdx = 1 + tc.index;
          if (!toolOpened.has(neutralIdx)) {
            const name = tc.function?.name || recommendStockTool.name;
            emit("tool_start", { index: neutralIdx, name });
            toolOpened.add(neutralIdx);
          }
          const partial = tc.function?.arguments;
          if (typeof partial === "string" && partial.length > 0) {
            emit("tool_json", { index: neutralIdx, partial });
          }
        }
      }

      if (choice.finish_reason) {
        if (textOpened) emit("block_stop", { index: 0 });
        for (const idx of toolOpened) emit("block_stop", { index: idx });
      }
    }

    emit("done", {});
  });
}
