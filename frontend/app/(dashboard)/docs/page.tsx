"use client";

import { useDashboard } from "@/components/layout/dashboard-shell";
import { DocsView } from "@/components/views/docs-view";

export default function DocsPage() {
  const { chat } = useDashboard();
  return <DocsView onQuickPrompt={chat.onQuickPrompt} />;
}
