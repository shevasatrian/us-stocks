import { anthropic, modelName } from "@/lib/ai/claude";
import { SYSTEM_PROMPT_FRAMEWORK } from "@/lib/ai/prompt";
import { recommendStockTool } from "@/lib/ai/tools";
import { buildContextParts } from "./context";
import { createSseResponse } from "./sse";
import { summarizePicks, type ChatProvider, type StreamArgs } from "./types";

export function anthropicProvider(): ChatProvider {
  return {
    name: "anthropic",
    stream(args: StreamArgs): Promise<Response> {
      return Promise.resolve(buildResponse(args));
    },
  };
}

function buildResponse(args: StreamArgs): Response {
  return createSseResponse(async (emit) => {
    const { screenerBlock, newsBlock, userBlock } = buildContextParts(args);
    const client = anthropic();
    const model = modelName();
    emit("meta", { provider: "anthropic", model });
    emit("picks", { items: summarizePicks(args.picks) });

    const messages: { role: "user" | "assistant"; content: unknown }[] =
      args.history.map((m) => ({ role: m.role, content: m.content }));
    messages.push({
      role: "user",
      content: [
        // Cache the screener block — it stays stable across follow-up turns
        // within the 2-min screener cache window, cutting input-token cost.
        { type: "text", text: screenerBlock, cache_control: { type: "ephemeral" } },
        { type: "text", text: newsBlock },
        { type: "text", text: userBlock },
      ],
    });

    const sdkStream = await client.messages.stream({
      model,
      max_tokens: 1500,
      tools: [recommendStockTool],
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT_FRAMEWORK,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: messages as Parameters<typeof client.messages.stream>[0]["messages"],
    });

    for await (const event of sdkStream) {
      switch (event.type) {
        case "content_block_start": {
          if (event.content_block.type === "tool_use") {
            emit("tool_start", { index: event.index, name: event.content_block.name });
          } else if (event.content_block.type === "text") {
            emit("text_start", { index: event.index });
          }
          break;
        }
        case "content_block_delta": {
          if (event.delta.type === "text_delta") {
            emit("text", { index: event.index, text: event.delta.text });
          } else if (event.delta.type === "input_json_delta") {
            emit("tool_json", { index: event.index, partial: event.delta.partial_json });
          }
          break;
        }
        case "content_block_stop":
          emit("block_stop", { index: event.index });
          break;
        case "message_stop":
          emit("done", {});
          break;
        default:
          break;
      }
    }
  });
}
