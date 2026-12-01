"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ComponentProps,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { Topbar } from "@/components/layout/topbar";
import { Sidebar } from "@/components/layout/sidebar";
import { DashboardLoading } from "@/components/layout/dashboard-loading";
import type { ChatView } from "@/components/chat/chat-view";

import { CommandPalette } from "@/components/modals/command-palette";
import { ModelModal } from "@/components/modals/model-modal";

import type {
  ChatMessageItem,
  ChatSessionSummary,
  SystemStatus,
  UpcomingEventsResponse,
} from "@/types";
import { api } from "@/lib/api";
import { playChime } from "@/lib/audio";
import { DASHBOARD_ROUTES, type DashboardRoute } from "@/lib/dashboard-routes";
import { toast } from "sonner";

interface DashboardContextValue {
  chat: Omit<ComponentProps<typeof ChatView>, "onOpenCritique">;
  isChatHistoryLoading: boolean;
  upcomingData: UpcomingEventsResponse | null | undefined;
  refreshUpcoming: () => Promise<void>;
  setPendingTasksCount: (count: number) => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function useDashboard() {
  const dashboard = useContext(DashboardContext);
  if (!dashboard) throw new Error("useDashboard must be used inside DashboardShell");
  return dashboard;
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isNavigating, startNavigation] = useTransition();

  const navigateTo = useCallback((route: DashboardRoute) => {
    if (route !== pathname) startNavigation(() => router.push(route));
  }, [pathname, router]);

  // System & Model Status
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [upcomingData, setUpcomingData] = useState<UpcomingEventsResponse | null | undefined>(undefined);
  const [pendingTasksCount, setPendingTasksCount] = useState<number | null>(null);

  // Chat Sessions & History State
  const [sessions, setSessions] = useState<ChatSessionSummary[] | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [isChatHistoryLoading, setIsChatHistoryLoading] = useState(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const currentSessionId = useRef<string | null>(null);
  const chatInitialization = useRef<Promise<void> | null>(null);
  const historyRequest = useRef(0);

  // Composer State
  const [selectedAgent, setSelectedAgent] = useState<string>("auto");
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [draft, setDraft] = useState("");

  // Modals Open State
  const [openCommand, setOpenCommand] = useState(false);
  const [openModel, setOpenModel] = useState(false);
  const needsModelStatus = pathname === "/chat" || openModel;

  const refreshUpcoming = useCallback(async (notify = false) => {
    try {
      const upcoming = await api.getUpcomingEvents(24);
      setUpcomingData(upcoming);
      if (notify && upcoming.imminent_count > 0) playChime("notification");
    } catch {
      setUpcomingData((current) => current ?? null);
    }
  }, []);

  const selectSession = useCallback((id: string | null) => {
    currentSessionId.current = id;
    setActiveSessionId(id);
    if (id) localStorage.setItem("local_assistant_active_session_id", id);
    else localStorage.removeItem("local_assistant_active_session_id");
  }, []);

  const loadSessionMessages = useCallback(async (sessionId: string) => {
    const request = ++historyRequest.current;
    setIsChatHistoryLoading(true);
    try {
      const detail = await api.getChatSessionDetail(sessionId);
      if (request === historyRequest.current) setMessages(detail.messages || []);
    } catch {
      if (request === historyRequest.current) {
        setMessages([]);
        toast.error("Không thể tải lịch sử trò chuyện");
      }
    } finally {
      if (request === historyRequest.current) setIsChatHistoryLoading(false);
    }
  }, []);

  const initializeChat = useCallback(() => {
    if (chatInitialization.current) return chatInitialization.current;

    chatInitialization.current = api.listChatSessions().then(async (items) => {
      setSessions(items);
      if (currentSessionId.current) return;
      const savedSessionId = localStorage.getItem("local_assistant_active_session_id");
      const session = items.find((item) => item.id === savedSessionId) ?? items[0];
      if (session) {
        selectSession(session.id);
        await loadSessionMessages(session.id);
      } else {
        setIsChatHistoryLoading(false);
      }
    }).catch(() => {
      chatInitialization.current = null;
      if (!currentSessionId.current) setIsChatHistoryLoading(false);
      toast.error("Không thể tải danh sách phiên trò chuyện");
    });

    return chatInitialization.current;
  }, [loadSessionMessages, selectSession]);

  useEffect(() => {
    if (pathname === "/chat") void initializeChat();
  }, [pathname, initializeChat]);

  useEffect(() => {
    if (!needsModelStatus) return;
    let active = true;
    api.getSystemStatus().then((result) => {
      if (active) setStatus(result);
    }).catch(() => {});
    return () => { active = false; };
  }, [needsModelStatus]);

  useEffect(() => {
    if (pathname === "/calendar") void refreshUpcoming();
  }, [pathname, refreshUpcoming]);

  useEffect(() => {
    const intervalId = setInterval(() => void refreshUpcoming(true), 30000);
    return () => clearInterval(intervalId);
  }, [refreshUpcoming]);

  const handleSelectSession = (id: string) => {
    selectSession(id);
    loadSessionMessages(id);
  };

  const handleNewSession = async () => {
    try {
      const newSess = await api.createChatSession("Cuộc trò chuyện mới");
      selectSession(newSess.id);
      setMessages([]);
      historyRequest.current += 1;
      setIsChatHistoryLoading(false);
      navigateTo("/chat");
      await initializeChat();
      setSessions((prev) => [newSess, ...(prev ?? []).filter((item) => item.id !== newSess.id)]);
      toast.success("Đã tạo phiên trò chuyện mới!");
    } catch (e: any) {
      toast.error(e.message || "Lỗi tạo phiên");
    }
  };

  const handleDeleteSession = async (id: string) => {
    if (!confirm("Bạn có chắc chắn muốn xóa phiên trò chuyện này không?")) return;
    try {
      await api.deleteChatSession(id);
      const updated = (sessions ?? []).filter((s) => s.id !== id);
      setSessions(updated);
      toast.info("Đã xóa phiên trò chuyện");

      if (activeSessionId === id) {
        if (updated.length > 0) {
          handleSelectSession(updated[0].id);
        } else {
          selectSession(null);
          localStorage.removeItem("local_assistant_active_session_id");
          setMessages([]);
          historyRequest.current += 1;
          setIsChatHistoryLoading(false);
        }
      }
    } catch (e: any) {
      toast.error(e.message || "Lỗi xóa phiên");
    }
  };

  // 3. Send Message Action
  const handleSendMessage = async (msg: string, file?: File, agent?: string) => {
    setIsLoading(true);
    await initializeChat();
    const sessionId = currentSessionId.current;

    // Optimistic UI for user message
    const tempUserMsg: ChatMessageItem = {
      id: "temp-" + Date.now(),
      session_id: sessionId || "",
      role: "user",
      content: msg + (file ? ` [Tài liệu: ${file.name}]` : ""),
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      let resp;
      if (file) {
        resp = await api.sendMessageWithFile(msg, file, sessionId || undefined);
      } else {
        resp = await api.sendMessage({
          message: msg,
          session_id: sessionId || undefined,
        });
      }

      if (resp.session_id) {
        selectSession(resp.session_id);
        // Refresh session list to show updated title
        api.listChatSessions().then(setSessions).catch(() => {});
      }

      const aiMsg: ChatMessageItem = {
        id: "ai-" + Date.now(),
        session_id: resp.session_id || sessionId || "",
        role: "ai",
        content: resp.response,
        thinking_process: resp.thinking_process,
        agents_invoked: resp.agents_invoked,
        created_at: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMsg]);
      playChime("success");
    } catch (e: any) {
      toast.error(e.message || "Lỗi giao tiếp với AI");
      const errorMsg: ChatMessageItem = {
        id: "err-" + Date.now(),
        session_id: sessionId || "",
        role: "ai",
        content: `❌ Lỗi máy chủ: ${e.message}`,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickPrompt = (promptText: string) => {
    navigateTo("/chat");
    handleSendMessage(promptText);
  };

  // 4. Keyboard Shortcuts (Ctrl+1..6, Ctrl+B, Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpenCommand((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setSidebarCollapsed((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && ["1", "2", "3", "4", "5", "6"].includes(e.key)) {
        e.preventDefault();
        navigateTo(DASHBOARD_ROUTES[Number(e.key) - 1]);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigateTo]);

  const dashboard: DashboardContextValue = {
    chat: {
      messages,
      isLoading,
      onSendMessage: handleSendMessage,
      onQuickPrompt: handleQuickPrompt,
      selectedAgent,
      onSelectAgent: setSelectedAgent,
      attachedFile,
      onAttachFile: setAttachedFile,
      draft,
      onDraftChange: setDraft,
    },
    isChatHistoryLoading,
    upcomingData,
    refreshUpcoming: () => refreshUpcoming(),
    setPendingTasksCount,
  };

  return (
    <div className="h-screen h-[100dvh] flex flex-col overflow-hidden bg-background">
      {/* VÙNG 1: TOPBAR */}
      <Topbar
        status={status}
        upcomingData={upcomingData}
        onRefreshNotifications={() => refreshUpcoming()}
        onNavigateToCalendar={() => navigateTo("/calendar")}
        onOpenModelModal={() => setOpenModel(true)}
        onOpenCommandPalette={() => setOpenCommand(true)}
        onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* BODY (SIDEBAR + WORKSPACE) */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* VÙNG 2: SIDEBAR */}
        <Sidebar
          pathname={pathname}
          onNavigate={navigateTo}
          sessions={sessions}
          isChatHistoryLoading={pathname === "/chat" && isChatHistoryLoading}
          activeSessionId={activeSessionId}
          onSelectSession={(id) => {
            handleSelectSession(id);
            navigateTo("/chat");
          }}
          onNewSession={handleNewSession}
          onDeleteSession={handleDeleteSession}
          pendingTasksCount={pendingTasksCount}
          readyTrain={false}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          onQuickSelectAgent={(agent) => {
            setSelectedAgent(agent);
            navigateTo("/chat");
            toast.info(`Đã chọn ${agent.toUpperCase()} Agent`);
          }}
        />

        <main className="flex-1 min-h-0 flex flex-col min-w-0 overflow-hidden relative">
          {isNavigating && <DashboardLoading />}
          <div className={isNavigating ? "hidden" : "flex flex-1 min-h-0 min-w-0 flex-col"}>
            <DashboardContext.Provider value={dashboard}>
              {children}
            </DashboardContext.Provider>
          </div>
        </main>
      </div>

      {/* MODALS */}
      <CommandPalette
        open={openCommand}
        onOpenChange={setOpenCommand}
        onSelectAction={navigateTo}
      />

      <ModelModal
        open={openModel}
        onOpenChange={setOpenModel}
        status={status}
        onReloadSuccess={() => api.getSystemStatus().then(setStatus)}
      />
    </div>
  );
}
