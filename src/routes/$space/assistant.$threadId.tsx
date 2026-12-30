import { createFileRoute } from "@tanstack/react-router";

import { ChatLayout, ChatThreadView } from "@/components/chat";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/$space/assistant/$threadId")({
  head: () => pageMeta("Conversation", "Your conversation with the assistant.", { index: false }),
  component: Thread,
});

function Thread() {
  const { threadId } = Route.useParams();
  return (
    <ChatLayout activeId={threadId}>
      <ChatThreadView key={threadId} threadId={threadId} />
    </ChatLayout>
  );
}
