"use client";

import { useState } from "react";
import { ChatView } from "@/components/chat/chat-view";
import { DashboardLoading } from "@/components/layout/dashboard-loading";
import { useDashboard } from "@/components/layout/dashboard-shell";
import { CritiqueModal } from "@/components/modals/critique-modal";

export default function ChatPage() {
  const { chat, isChatHistoryLoading } = useDashboard();
  const [critique, setCritique] = useState<{ prompt: string; response: string } | null>(null);

  if (isChatHistoryLoading) {
    return <DashboardLoading message="Đang tải hội thoại…" />;
  }

  return (
    <>
      <ChatView {...chat} onOpenCritique={(prompt, response) => setCritique({ prompt, response })} />
      <CritiqueModal
        open={critique !== null}
        onOpenChange={(open) => {
          if (!open) setCritique(null);
        }}
        prompt={critique?.prompt ?? ""}
        initialResponse={critique?.response ?? ""}
      />
    </>
  );
}
