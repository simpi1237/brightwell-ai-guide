import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";
import { ServiceError, type ChatService } from "../types";
import { check } from "./errors";

const FAILED = "The assistant couldn't reply. Please try again.";

const eventSchema = z.union([
  z.object({ type: z.literal("delta"), text: z.string() }),
  z.object({ type: z.literal("done") }),
  z.object({ type: z.literal("error"), message: z.string() }),
]);

export const cloudChat = (userId: string): ChatService => ({
  async listThreads() {
    const { data, error } = await supabase
      .from("chat_threads")
      .select("id, title, updated_at")
      .order("updated_at", { ascending: false })
      .limit(100);
    check(error, "We couldn't load your conversations.");
    return (data ?? []).map((t) => ({ id: t.id, title: t.title, updatedAt: t.updated_at }));
  },
  async createThread() {
    const { data, error } = await supabase
      .from("chat_threads")
      .insert({ user_id: userId })
      .select("id, title, updated_at")
      .single();
    check(error, "We couldn't start a conversation. Please try again.");
    if (!data) throw new ServiceError(FAILED);
    return { id: data.id, title: data.title, updatedAt: data.updated_at };
  },
  async deleteThread(id) {
    const { error } = await supabase.from("chat_threads").delete().eq("id", id);
    check(error, "We couldn't delete this conversation. Please try again.");
  },
  async listMessages(threadId) {
    // Newest first with a cap, then reversed, so long conversations keep their latest messages.
    const { data, error } = await supabase
      .from("chat_messages")
      .select("id, role, content, created_at")
      .eq("thread_id", threadId)
      .order("created_at", { ascending: false })
      .limit(500);
    check(error, "We couldn't load this conversation.");
    return (data ?? []).reverse().map((m) => ({
      id: m.id,
      role: m.role === "user" ? "user" : "assistant",
      content: m.content,
      createdAt: m.created_at,
    }));
  },
  async clearMessages(threadId) {
    const { error } = await supabase.from("chat_messages").delete().eq("thread_id", threadId);
    check(error, "We couldn't clear this conversation. Please try again.");
  },
  async send(threadId, text, onText) {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ threadId, text }),
    }).catch(() => {
      throw new ServiceError("You seem to be offline. Check your connection and try again.");
    });
    if (!response.ok || !response.body) {
      throw new ServiceError(
        response.status === 401 ? "Please sign in again to continue." : FAILED,
      );
    }

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    let reply = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const event = eventSchema.parse(JSON.parse(line));
        if (event.type === "done") return;
        if (event.type === "error") throw new ServiceError(event.message);
        reply += event.text;
        onText(reply);
      }
    }
    throw new ServiceError(FAILED);
  },
});
