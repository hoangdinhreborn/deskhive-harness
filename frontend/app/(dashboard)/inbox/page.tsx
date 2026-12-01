"use client";

import { useState } from "react";
import { useDashboard } from "@/components/layout/dashboard-shell";
import { DailyDigestModal } from "@/components/modals/daily-digest-modal";
import { SendEmailModal } from "@/components/modals/send-email-modal";
import { InboxView } from "@/components/views/inbox-view";

export default function InboxPage() {
  const { chat } = useDashboard();
  const [openSendEmail, setOpenSendEmail] = useState(false);
  const [openDailyDigest, setOpenDailyDigest] = useState(false);

  return (
    <>
      <InboxView
        onQuickPrompt={chat.onQuickPrompt}
        onOpenSendModal={() => setOpenSendEmail(true)}
        onOpenDailyDigestModal={() => setOpenDailyDigest(true)}
      />
      <SendEmailModal open={openSendEmail} onOpenChange={setOpenSendEmail} />
      <DailyDigestModal open={openDailyDigest} onOpenChange={setOpenDailyDigest} />
    </>
  );
}
