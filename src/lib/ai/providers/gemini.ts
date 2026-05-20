import { GoogleGenAI } from "@google/genai";
import type {
  Content,
  FunctionDeclaration,
  GenerateContentResponse,
} from "@google/genai";
import { SYSTEM_PROMPT_FRAMEWORK } from "@/lib/ai/prompt";
import { recommendStockTool } from "@/lib/ai/tools";
import { buildContextParts } from "./context";
import { createSseResponse } from "./sse";
import { summarizePicks, type ChatProvider, type StreamArgs } from "./types";

let _client: GoogleGenAI | null = null;
function getClient(): GoogleGenAI {
  if (_client) return _client;
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GOOGLE_API_KEY missing. Set it in .env.local (or use a different AI_PROVIDER).",
    );
  }
  _client = new GoogleGenAI({ apiKey });
  return _client;
}

function modelName(): string {
  return process.env.GOOGLE_MODEL || "gemini-2.5-flash";
}

function buildFunctionDecl(): FunctionDeclaration {
  return {
    name: recommendStockTool.name,
    description: recommendStockTool.description,
    // Use raw JSON Schema passthrough; mutually exclusive with `parameters`.
    parametersJsonSchema: recommendStockTool.input_schema,
  };
}

export function geminiProvider(): ChatProvider {
  return {
    name: "gemini",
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
    emit("meta", { provider: "gemini", model });
    emit("picks", { items: summarizePicks(args.picks) });

    const historyContents: Content[] = args.history.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));
    const contents: Content[] = [
      ...historyContents,
      { role: "user", parts: [{ text: combinedUserText }] },
    ];

    const stream = await client.models.generateContentStream({
      model,
      contents,
      config: {
        systemInstruction: SYSTEM_PROMPT_FRAMEWORK,
        tools: [{ functionDeclarations: [buildFunctionDecl()] }],
      },
    });

    // Gemini parts arrive whole, not delta-style.
    // Slot 0 reserved for streaming text; tool calls take 1+.
    let nextToolIndex = 1;
    let textOpened = false;

    for await (const chunk of stream as AsyncIterable<GenerateContentResponse>) {
      const parts = chunk.candidates?.[0]?.content?.parts ?? [];
      for (const part of parts) {
        if (typeof part.text === "string" && part.text.length > 0) {
          if (!textOpened) {
            emit("text_start", { index: 0 });
            textOpened = true;
          }
          emit("text", { index: 0, text: part.text });
        }
        if (part.functionCall) {
          const idx = nextToolIndex++;
          const name = part.functionCall.name || recommendStockTool.name;
          emit("tool_start", { index: idx, name });
          const argsJson = JSON.stringify(part.functionCall.args ?? {});
          emit("tool_json", { index: idx, partial: argsJson });
          emit("block_stop", { index: idx });
        }
      }
    }
    if (textOpened) emit("block_stop", { index: 0 });
    emit("done", {});
  });
}
