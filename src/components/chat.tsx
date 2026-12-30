import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { formatDistanceToNow, parseISO } from "date-fns";
import { Eraser, MessageSquarePlus, RefreshCw, SendHorizontal, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { BrandMark } from "@/components/brand";
import { ConfirmButton } from "@/components/confirm-button";
import { EmergencyBanner, Loaded } from "@/components/health-ui";
import { Button } from "@/components/ui/button";
import { errorText, useHealth, useHealthAction, useMessages } from "@/hooks/use-health";
import { detectEmergency } from "@/lib/emergency";
import { cn } from "@/lib/utils";
import { useServices } from "@/services/context";

const SUGGESTED = [
  "What should I ask my doctor about high blood pressure?",
  "How much sleep do adults need?",
  "When is a fever something to worry about?",
  "How do I read a cholesterol result?",
];

/** A first message typed before its conversation exists, handed to the conversation page. */
const firstMessages = new Map<string, string>();

export function ChatLayout({ activeId, children }: { activeId?: string; children: ReactNode }) {
  const { space } = useServices();
  const threads = useHealth("threads");
  const navigate = useNavigate();
  const remove = useHealthAction((s, id: string) => s.chat.deleteThread(id), {
    refresh: ["threads"],
    success: "Conversation deleted",
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <section aria-label="Conversations" className={cn("min-w-0", activeId && "hidden lg:block")}>
        <h1 className="text-3xl font-bold">Health assistant</h1>
        <Button className="mt-5 w-full" asChild>
          <Link to="/$space/assistant" params={{ space }}>
            <MessageSquarePlus /> New conversation
          </Link>
        </Button>
        <h2 className="mt-7 mb-2 text-sm font-semibold text-muted-foreground">
          Past conversations
        </h2>
        <Loaded query={threads}>
          {(data) =>
            data.length === 0 ? (
              <p className="text-sm text-muted-foreground">Your conversations are saved here.</p>
            ) : (
              <ul className="-mx-2 max-h-56 overflow-y-auto lg:max-h-[calc(100vh-20rem)]">
                {data.map((thread) => (
                  <li
                    key={thread.id}
                    className={cn(
                      "group flex items-center rounded-xl transition-colors hover:bg-muted",
                      thread.id === activeId && "bg-accent hover:bg-accent",
                    )}
                  >
                    <Link
                      to="/$space/assistant/$threadId"
                      params={{ space, threadId: thread.id }}
                      className="min-w-0 flex-1 rounded-xl px-3 py-2.5"
                    >
                      <span className="block truncate text-sm font-medium">{thread.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(parseISO(thread.updatedAt), { addSuffix: true })}
                      </span>
                    </Link>
                    <ConfirmButton
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="mr-1 text-muted-foreground"
                          aria-label={`Delete ${thread.title}`}
                        >
                          <Trash2 />
                        </Button>
                      }
                      title="Delete this conversation?"
                      description="Its messages are removed for good."
                      confirm="Delete"
                      onConfirm={() =>
                        remove.mutate(thread.id, {
                          onSuccess: () => {
                            if (thread.id === activeId)
                              void navigate({ to: "/$space/assistant", params: { space } });
                          },
                        })
                      }
                    />
                  </li>
                ))}
              </ul>
            )
          }
        </Loaded>
      </section>
      <section
        aria-label="Conversation"
        className="flex h-[calc(100dvh-13rem)] min-h-[30rem] min-w-0 flex-col overflow-hidden rounded-3xl border bg-card shadow-card lg:h-[calc(100dvh-8rem)]"
      >
        {children}
      </section>
    </div>
  );
}

export function NewChat() {
  const { space } = useServices();
  const navigate = useNavigate();
  const create = useHealthAction((s) => s.chat.createThread(), { refresh: ["threads"] });

  const start = (text: string) => {
    if (create.isPending) return;
    create.mutate(undefined, {
      onSuccess: (thread) => {
        firstMessages.set(thread.id, text);
        void navigate({
          to: "/$space/assistant/$threadId",
          params: { space, threadId: thread.id },
        });
      },
    });
  };

  return (
    <>
      <div className="wash flex flex-1 flex-col items-center justify-center overflow-y-auto px-5 py-8 text-center">
        <Welcome onPick={start} />
      </div>
      <Composer busy={create.isPending} onSend={start} />
    </>
  );
}

function Welcome({ onPick }: { onPick: (text: string) => void }) {
  return (
    <div className="rise-in w-full max-w-xl">
      <BrandMark className="mx-auto size-14" />
      <h2 className="mt-4 text-3xl font-bold">What’s on your mind?</h2>
      <p className="mt-2 text-secondary-foreground">
        I’m an AI assistant for general health questions. I can’t replace a doctor.
      </p>
      <div className="mt-7 grid gap-2.5 text-left sm:grid-cols-2">
        {SUGGESTED.map((question) => (
          <button
            key={question}
            type="button"
            onClick={() => onPick(question)}
            className="cursor-pointer rounded-2xl bg-card p-4 text-sm font-medium shadow-card transition-transform duration-300 hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-hidden"
          >
            {question}
          </button>
        ))}
      </div>
    </div>
  );
}

interface Turn {
  text: string;
  reply: string;
  error?: string;
}

export function ChatThreadView({ threadId }: { threadId: string }) {
  const { services, scope, space } = useServices();
  const queryClient = useQueryClient();
  const messages = useMessages(threadId);
  const [turn, setTurn] = useState<Turn | null>(null);
  const busy = turn !== null && !turn.error;

  const send = useCallback(
    async (text: string) => {
      setTurn({ text, reply: "" });
      try {
        await services.chat.send(threadId, text, (reply) => setTurn({ text, reply }));
        await Promise.all([
          queryClient.refetchQueries({ queryKey: [scope, "messages", threadId] }),
          queryClient.invalidateQueries({ queryKey: [scope, "threads"] }),
        ]);
        setTurn(null);
      } catch (error) {
        setTurn({ text, reply: "", error: errorText(error) });
      }
    },
    [services, scope, threadId, queryClient],
  );

  const loaded = messages.isSuccess;
  useEffect(() => {
    const first = firstMessages.get(threadId);
    if (!loaded || !first) return;
    firstMessages.delete(threadId);
    void send(first);
  }, [loaded, threadId, send]);

  const clear = useHealthAction((s) => s.chat.clearMessages(threadId), {
    refresh: [],
    success: "Conversation cleared",
  });

  const saved = messages.data ?? [];
  // After a failed reply the server may already hold the question; don't show it twice.
  const last = saved.at(-1);
  const showTurnText = turn && !(last?.role === "user" && last.content === turn.text);
  const lastQuestion = turn?.text ?? saved.filter((m) => m.role === "user").at(-1)?.content ?? "";
  const unanswered = !turn && last?.role === "user" ? last.content : null;

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <BrandMark className="size-8" />
          <div className="min-w-0">
            <p className="font-display font-semibold">Healthcare AI+ assistant</p>
            <p className="truncate text-xs text-muted-foreground">
              {space === "demo" ? "Scripted demo replies, not AI" : "AI, general information only"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button variant="ghost" size="icon" className="lg:hidden" asChild>
            <Link to="/$space/assistant" params={{ space }} aria-label="All conversations">
              <MessageSquarePlus />
            </Link>
          </Button>
          <ConfirmButton
            trigger={
              <Button variant="ghost" size="sm" disabled={busy || saved.length === 0}>
                <Eraser /> Clear<span className="hidden sm:inline"> conversation</span>
              </Button>
            }
            title="Clear this conversation?"
            description="All messages in it are removed for good."
            confirm="Clear"
            onConfirm={() =>
              clear.mutate(undefined, {
                onSuccess: () => {
                  setTurn(null);
                  void queryClient.refetchQueries({ queryKey: [scope, "messages", threadId] });
                },
              })
            }
          />
        </div>
      </div>

      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="mx-auto max-w-3xl gap-6 px-4 py-6 sm:px-6">
          <Loaded query={messages}>
            {(data) => (
              <>
                {data.length === 0 && !turn && <Welcome onPick={(text) => void send(text)} />}
                {data.map((m) => (
                  <Bubble key={m.id} from={m.role}>
                    {m.content}
                  </Bubble>
                ))}
              </>
            )}
          </Loaded>
          {turn && showTurnText && <Bubble from="user">{turn.text}</Bubble>}
          <EmergencyBanner kind={detectEmergency(lastQuestion)} />
          {busy &&
            (turn.reply ? (
              <Bubble from="assistant">{turn.reply}</Bubble>
            ) : (
              <div role="status">
                <Shimmer>Writing a reply…</Shimmer>
              </div>
            ))}
          {(turn?.error || unanswered) && (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-3 rounded-xl bg-high p-4 text-sm text-high-ink"
            >
              <span className="flex-1">{turn?.error ?? "This question has no reply yet."}</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void send(turn?.text ?? unanswered ?? "")}
              >
                <RefreshCw /> Try again
              </Button>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <Composer busy={busy || !loaded} onSend={(text) => void send(text)} />
    </>
  );
}

function Bubble({ from, children }: { from: "user" | "assistant"; children: string }) {
  return (
    <Message from={from}>
      <MessageContent
        className={cn(
          "text-base",
          from === "user" &&
            "group-[.is-user]:rounded-2xl group-[.is-user]:rounded-br-md group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground",
        )}
      >
        {from === "assistant" ? (
          <MessageResponse>{children}</MessageResponse>
        ) : (
          <p className="break-words whitespace-pre-wrap">{children}</p>
        )}
      </MessageContent>
    </Message>
  );
}

function Composer({ busy, onSend }: { busy: boolean; onSend: (text: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!busy) box.current?.querySelector("textarea")?.focus({ preventScroll: true });
  }, [busy]);

  return (
    <div ref={box} className="border-t bg-card p-3 sm:p-4">
      <PromptInput
        className="mx-auto max-w-3xl"
        onSubmit={({ text }) => {
          const message = text.trim();
          if (message && !busy) onSend(message);
        }}
      >
        <PromptInputTextarea
          aria-label="Your question"
          placeholder="Ask a health question"
          maxLength={4000}
          className="min-h-12"
        />
        <PromptInputFooter className="justify-between">
          <span className="text-xs text-muted-foreground">
            Not for emergencies. Can’t replace a doctor.
          </span>
          <PromptInputSubmit
            status={busy ? "submitted" : "ready"}
            disabled={busy}
            aria-label="Send"
            {...(busy ? {} : { children: <SendHorizontal className="size-4" /> })}
          />
        </PromptInputFooter>
      </PromptInput>
    </div>
  );
}
