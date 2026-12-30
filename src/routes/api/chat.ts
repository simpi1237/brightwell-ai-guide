import { createClient } from "@supabase/supabase-js";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";

const bodySchema = z.object({
  threadId: z.string().uuid(),
  text: z.string().trim().min(1).max(4000),
});

const HISTORY_LIMIT = 24;

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // JSON only: a cross-site form cannot send this content type without a preflight.
        if (!request.headers.get("content-type")?.includes("application/json"))
          return new Response("Unsupported", { status: 415 });

        const { authenticateRequest } = await import("@/integrations/supabase/auth-factory.server");
        const auth = await authenticateRequest(request).catch(() => null);
        if (!auth) return new Response("Unauthorized", { status: 401 });

        const body = bodySchema.safeParse(await request.json().catch(() => null));
        if (!body.success) return new Response("Invalid message", { status: 400 });
        const { threadId, text } = body.data;

        const supabase = createClient<Database>(
          process.env["SUPABASE_URL"] ?? "",
          process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "",
          { accessToken: async () => auth.accessToken },
        );

        const thread = await supabase
          .from("chat_threads")
          .select("id")
          .eq("id", threadId)
          .eq("user_id", auth.userId)
          .maybeSingle();
        if (!thread.data) return new Response("Not found", { status: 404 });

        const recent = await supabase
          .from("chat_messages")
          .select("role, content")
          .eq("thread_id", threadId)
          .order("created_at", { ascending: false })
          .limit(HISTORY_LIMIT);
        if (recent.error) return new Response("Unavailable", { status: 503 });

        // A retry after a failed reply finds its own message already saved.
        const latest = recent.data[0];
        const isRetry = latest?.role === "user" && latest.content === text;
        if (!isRetry) {
          const saved = await supabase
            .from("chat_messages")
            .insert({ user_id: auth.userId, thread_id: threadId, role: "user", content: text });
          if (saved.error) return new Response("Unavailable", { status: 503 });
        }
        await supabase
          .from("chat_threads")
          .update({
            updated_at: new Date().toISOString(),
            ...(recent.data.length === 0 ? { title: text.slice(0, 80) } : {}),
          })
          .eq("id", threadId);

        const history = recent.data.reverse().map((m) => ({
          role: m.role === "user" ? ("user" as const) : ("assistant" as const),
          content: m.content,
        }));
        if (!isRetry) history.push({ role: "user", content: text });

        const { aiErrorMessage, patientContext, streamChatReply } = await import("@/lib/ai.server");
        const encoder = new TextEncoder();
        let open = true;

        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            const send = (event: object) => {
              if (open) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
            };
            try {
              const events = await streamChatReply(
                history,
                await patientContext(supabase, auth.userId),
              );
              let reply = "";
              let completed = false;
              for await (const event of events) {
                if (event.type === "response.output_text.delta") {
                  reply += event.delta;
                  send({ type: "delta", text: event.delta });
                }
                if (event.type === "response.completed") completed = true;
              }
              if (!completed || !reply.trim()) throw new Error("Chat reply ended early");
              const saved = await supabase.from("chat_messages").insert({
                user_id: auth.userId,
                thread_id: threadId,
                role: "assistant",
                content: reply,
              });
              if (saved.error) throw new Error(saved.error.message);
              send({ type: "done" });
            } catch (error) {
              console.error("Chat reply failed", error);
              send({ type: "error", message: aiErrorMessage(error) });
            } finally {
              if (open) controller.close();
            }
          },
          cancel() {
            open = false; // The reply keeps generating so it is still saved for the next visit.
          },
        });

        return new Response(stream, {
          headers: {
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "private, no-store",
          },
        });
      },
    },
  },
});
