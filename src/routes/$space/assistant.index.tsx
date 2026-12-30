import { createFileRoute } from "@tanstack/react-router";

import { ChatLayout, NewChat } from "@/components/chat";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/$space/assistant/")({
  head: () => pageMeta("Health assistant", "Ask general health questions.", { index: false }),
  component: Assistant,
});

function Assistant() {
  return (
    <ChatLayout>
      <NewChat />
    </ChatLayout>
  );
}
