"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { DashboardLoading } from "@/components/layout/dashboard-loading";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Mail,
  Send,
  Search,
  Sparkles,
  CalendarPlus,
  Lightbulb,
  Clock,
  User,
  Inbox as InboxIcon,
  FolderTree,
  FileText,
  RotateCw,
  Plus,
  CheckSquare,
  Database,
  Eye,
  Code,
  Zap,
  Brain,
  ShieldCheck,
  History,
  FlaskConical,
  MessageSquareWarning,
  Check,
  X,
  AlertCircle,
  FolderInput,
} from "lucide-react";
import { ProcessedEmail } from "@/types";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { ClassificationLogsModal } from "@/components/modals/classification-logs-modal";
import { ClassificationFeedbackModal } from "@/components/modals/classification-feedback-modal";
import { ClassificationPreviewModal } from "@/components/modals/classification-preview-modal";
import { FolderRulesModal } from "@/components/modals/folder-rules-modal";

interface InboxViewProps {
  onQuickPrompt: (promptText: string) => void;
  onOpenSendModal: () => void;
  onOpenDailyDigestModal?: () => void;
}

export function InboxView({
  onQuickPrompt,
  onOpenSendModal,
  onOpenDailyDigestModal,
}: InboxViewProps) {
  const [folder, setFolder] = useState("INBOX");
  const activeFolder = useRef("INBOX");
  const emailListRequest = useRef(0);
  const folderLoad = useRef<Promise<void> | null>(null);
  const showingRawEmails = useRef(false);
  const [availableFolders, setAvailableFolders] = useState<string[]>(["INBOX"]);
  const [userGmailLabels, setUserGmailLabels] = useState<string[]>([]);
  const [systemGmailLabels, setSystemGmailLabels] = useState<string[]>(["INBOX", "SENT", "STARRED", "IMPORTANT"]);
  const [whitelist, setWhitelist] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(true);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [emails, setEmails] = useState<ProcessedEmail[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<ProcessedEmail | null>(null);
  const [clickedEmailIds, setClickedEmailIds] = useState<Set<string>>(new Set());
  const [emailTab, setEmailTab] = useState<"all" | "unclicked" | "pending" | "unclassified" | "classified">("all");
  const [viewMode, setViewMode] = useState<"preview" | "raw">("preview");

  // Classification modals & state
  const [openLogsModal, setOpenLogsModal] = useState(false);
  const [openFeedbackModal, setOpenFeedbackModal] = useState(false);
  const [openPreviewModal, setOpenPreviewModal] = useState(false);
  const [openFolderRules, setOpenFolderRules] = useState(false);
  const [isClassifying, setIsClassifying] = useState(false);
  const [isReprocessing, setIsReprocessing] = useState(false);
  const [classificationStatus, setClassificationStatus] = useState<{
    is_busy: boolean;
    pending_jobs: number;
    processing_jobs: number;
    active_queue: number;
    failed_jobs: number;
    completed_jobs: number;
    total_emails: number;
    classified_emails: number;
  } | null>(null);

  // 1. Load real Gmail labels + custom folders directly from Gmail API
  const loadFolders = useCallback(async () => {
    try {
      const data = await api.getEmailLabels();
      if (data) {
        if (data.folders && data.folders.length > 0) {
          setAvailableFolders(data.folders);
        }
        if (data.user_labels) {
          setUserGmailLabels(data.user_labels);
        }
        if (data.system_labels && data.system_labels.length > 0) {
          setSystemGmailLabels(data.system_labels);
        }
      }
    } catch (e) {
      // Fallback
    }
  }, []);

  // 2. Load already scanned emails from database
  const loadSavedEmailsFromDB = useCallback(async (targetFolder = activeFolder.current): Promise<boolean | null> => {
    if (targetFolder !== activeFolder.current) return null;
    const request = ++emailListRequest.current;
    try {
      const { items } = await api.getProcessedEmails({
        folder: targetFolder === "ALL" ? undefined : targetFolder,
        page: 1,
        page_size: 50,
      });
      if (request !== emailListRequest.current) return null;
      if (!items.length && showingRawEmails.current) return false;

      showingRawEmails.current = false;
      setEmails(items);
      setSelectedEmail((prev) => items.find((item) => item.id === prev?.id) ?? items[0] ?? null);
      return items.length > 0;
    } catch (e) {
      console.warn("Chưa có email trong CSDL", e);
      return null;
    }
  }, []);

  // 3. Fallback: load raw emails from Gmail
  const loadInitialRawEmails = async (targetFolder: string) => {
    const request = ++emailListRequest.current;
    try {
      const res = await api.fetchRawEmails({
        folder_name: targetFolder,
        unread_only: unreadOnly,
        limit: 10,
      });
      if (request !== emailListRequest.current) return;
      const items: ProcessedEmail[] = (res.items || []).map((m) => ({
        id: m.id,
        sender: m.sender_name ? `${m.sender_name} <${m.sender_email}>` : m.sender_email,
        sender_name: m.sender_name,
        sender_email: m.sender_email,
        subject: m.subject,
        received_time: m.received_time,
        folder: m.folder || targetFolder,
        urgency: "Chưa phân tích AI",
        summary: m.body || "(Không có nội dung văn bản)",
        has_attachments: m.has_attachments,
        pdf_filename: m.attachments && m.attachments[0] ? m.attachments[0] : null,
        classification_status: "PENDING",
      }));
      showingRawEmails.current = items.length > 0;
      setEmails(items);
      setSelectedEmail((prev) => items.find((item) => item.id === prev?.id) ?? items[0] ?? null);
      setNextPageToken(res.next_page_token || null);
    } catch {
      if (request === emailListRequest.current) toast.error("Không thể tải email từ Gmail");
    }
  };

  const loadFolderEmails = async (targetFolder: string) => {
    const savedEmails = loadSavedEmailsFromDB(targetFolder);
    const requestId = emailListRequest.current;
    const request = savedEmails.then(async (hasSaved) => {
      if (!hasSaved && requestId === emailListRequest.current && targetFolder === activeFolder.current) {
        await loadInitialRawEmails(targetFolder);
      }
    });
    folderLoad.current = request;
    try {
      await request;
    } finally {
      if (folderLoad.current === request) folderLoad.current = null;
    }
  };

  const handleFolderChange = async (newFolder: string) => {
    activeFolder.current = newFolder;
    showingRawEmails.current = false;
    setFolder(newFolder);
    setNextPageToken(null);
    await loadFolderEmails(newFolder);
  };

  const fetchClassificationStatus = useCallback(async () => {
    try {
      const st = await api.getClassificationStatus();
      setClassificationStatus(st);
      return st;
    } catch {
      return null;
    }
  }, []);

  const handleRefreshEmails = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([loadFolderEmails(activeFolder.current), fetchClassificationStatus()]);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Restore clicked email IDs from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("office_agents_clicked_emails");
      if (saved) {
        setClickedEmailIds(new Set(JSON.parse(saved)));
      }
    } catch {}
  }, []);

  const handleSelectEmail = (em: ProcessedEmail) => {
    setSelectedEmail(em);
    setClickedEmailIds((prev) => {
      if (prev.has(em.id)) return prev;
      const next = new Set(prev);
      next.add(em.id);
      try {
        localStorage.setItem("office_agents_clicked_emails", JSON.stringify(Array.from(next)));
      } catch {}
      return next;
    });
  };

  const isClassifiedEmail = (em: ProcessedEmail): boolean => {
    return (
      em.classification_status === "CLASSIFIED" ||
      em.classification_status === "MANUAL" ||
      em.classification_status === "SUGGESTED" ||
      Boolean(em.is_manually_classified)
    );
  };

  useEffect(() => {
    let active = true;
    void loadFolderEmails("INBOX").finally(() => {
      if (active) setIsInitialLoading(false);
    });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (isInitialLoading) return;
    void loadFolders();
    void fetchClassificationStatus();
  }, [isInitialLoading, loadFolders, fetchClassificationStatus]);

  useEffect(() => {
    if (isInitialLoading) return;

    let active = true;
    let refreshing = false;
    let lastSyncedStatus: string | undefined;

    const refreshEmails = async () => {
      if (refreshing || folderLoad.current) return;
      refreshing = true;
      try {
        const status = await fetchClassificationStatus();
        if (!status || !active || folderLoad.current || folder !== activeFolder.current) return;

        const snapshot = JSON.stringify(status);
        if (snapshot === lastSyncedStatus && status.active_queue === 0) return;

        const loaded = await loadSavedEmailsFromDB(folder);
        if (loaded !== null) lastSyncedStatus = snapshot;
      } finally {
        refreshing = false;
      }
    };

    const interval = setInterval(refreshEmails, 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [folder, isInitialLoading, fetchClassificationStatus, loadSavedEmailsFromDB]);

  // 4. Scan emails:
  // - Khi tích checkbox (unreadOnly=true): Quét tất cả email chưa đọc
  // - Khi bỏ tích checkbox (unreadOnly=false): Quét email chưa được hệ thống phân loại, bất kể trạng thái đọc
  const handleScanEmails = async () => {
    setIsScanning(true);
    try {
      const senders = whitelist
        ? whitelist.split(",").map((s) => s.trim()).filter(Boolean)
        : [];
      const res = await api.analyzeEmails({
        folder_name: folder,
        allowed_senders: senders,
        unread_only: unreadOnly,
        limit: unreadOnly ? 50 : 25,
      });
      const items = res.items || [];
      await loadSavedEmailsFromDB();
      fetchClassificationStatus();

      if (unreadOnly) {
        if (items.length > 0) {
          toast.success(`Đã quét tất cả email chưa đọc (${items.length} email) và đưa vào xử lý phân loại!`);
        } else {
          toast.info("Không có email chưa đọc nào trong hộp thư.");
        }
      } else {
        toast.success(`Đã quét các email chưa phân loại (bất kể trạng thái đọc) và đưa vào xử lý!`);
      }
    } catch (e: any) {
      toast.error(e.message || "Lỗi quét email");
    } finally {
      setIsScanning(false);
    }
  };

  // 6. Trigger Background Poller
  const handleTriggerPoll = async () => {
    setIsPolling(true);
    try {
      toast.info("Đang kích hoạt chu kỳ quét ngầm Outbound...");
      await api.triggerEmailPollNow();
      toast.success("Đã hoàn thành chu kỳ quét email!");
      await loadSavedEmailsFromDB();
    } catch (e: any) {
      toast.error(e.message || "Lỗi quét ngầm");
    } finally {
      setIsPolling(false);
    }
  };

  // 7. Save Email As Task into Database
  const handleSaveAsTask = async () => {
    if (!selectedEmail) return;
    try {
      const isUrgent = selectedEmail.urgency === "Khẩn cấp";
      const isHigh = selectedEmail.urgency === "Cao";
      await api.createTask({
        title: `[Email] ${selectedEmail.subject}`,
        priority: isUrgent ? "high" : isHigh ? "high" : "medium",
        source_type: "email",
      });
      toast.success("Đã tạo và lưu công việc vào cơ sở dữ liệu (Tasks)!");
    } catch (e: any) {
      toast.error(e.message || "Lỗi tạo công việc");
    }
  };

  // 8. Classification: Manual classify / Reclassify
  const handleClassifyEmail = async () => {
    if (!selectedEmail) return;
    setIsClassifying(true);
    try {
      const res = await api.classifyEmail(selectedEmail.id, true);
      toast.success(`Kết quả: ${res.status} → ${res.folder || "INBOX"} (${res.method})`);
      await loadSavedEmailsFromDB();
    } catch (e: any) {
      toast.error(e.message || "Lỗi phân loại email");
    } finally {
      setIsClassifying(false);
    }
  };

  // 9. Classification: Confirm or Reject Suggestion
  const handleConfirmSuggestion = async (emailId: string, accept: boolean, correctedFolder?: string) => {
    try {
      const res = await api.confirmClassificationSuggestion(emailId, accept, correctedFolder);
      toast.success(
        accept
          ? `Đã chuyển email vào thư mục "${res.final_folder}"!`
          : `Đã từ chối đề xuất và gán thư mục "${res.final_folder}".`
      );
      await loadSavedEmailsFromDB();
    } catch (e: any) {
      toast.error(e.message || "Lỗi xác nhận đề xuất");
    }
  };

  // 10. Classification: Manually move email folder
  const handleMoveFolder = async (newFolder: string) => {
    if (!selectedEmail) return;
    try {
      await api.moveEmailFolder(selectedEmail.id, newFolder);
      toast.success(`Đã chuyển email sang thư mục "${newFolder}" (Thủ công)!`);
      await loadSavedEmailsFromDB();
    } catch (e: any) {
      toast.error(e.message || "Lỗi chuyển thư mục");
    }
  };

  // 11. Batch Reprocess - Phân loại lại toàn bộ: Xử lý lại cả email đã được phân loại
  const handleReprocessAll = async () => {
    setIsReprocessing(true);
    try {
      const res = await api.reprocessClassification(undefined, true, true);
      toast.success(res.message || "Đã đưa toàn bộ email (bao gồm cả email đã phân loại) vào hàng đợi phân loại lại!");
      await loadSavedEmailsFromDB();
      fetchClassificationStatus();
    } catch (e: any) {
      toast.error(e.message || "Lỗi phân loại lại toàn bộ");
    } finally {
      setIsReprocessing(false);
    }
  };

  const getUrgencyBadge = (urgency?: string) => {
    switch (urgency) {
      case "Khẩn cấp":
        return {
          className:
            "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-400/40 font-bold",
          text: "Khẩn cấp",
        };
      case "Cao":
        return {
          className:
            "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-400/40 font-semibold",
          text: "Cao",
        };
      case "Thấp":
        return {
          className:
            "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700",
          text: "Thấp",
        };
      default:
        return {
          className:
            "bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-400/30",
          text: urgency || "Trung bình",
        };
    }
  };

  const getClassificationBadge = (em: ProcessedEmail) => {
    const status = em.classification_status;
    const method = em.classification_method;
    const confidence = em.confidence_score;

    if (status === "SUGGESTED") {
      return (
        <span
          className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-400/50 font-bold flex items-center gap-1 shadow-xs"
          title="Đề xuất phân loại cần bạn xác nhận"
        >
          {method === "RULE_BASED" ? (
            <Zap className="h-2.5 w-2.5 text-amber-500" />
          ) : (
            <Brain className="h-2.5 w-2.5 text-purple-500" />
          )}
          <span>Đề xuất: {em.suggested_folder}</span>
          {confidence && (
            <span className="font-mono text-[8px] font-bold">
              ({Math.round(confidence * 100)}%)
            </span>
          )}
        </span>
      );
    }

    if (status === "CLASSIFIED") {
      return (
        <span
          className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 font-bold flex items-center gap-0.5 shadow-xs"
          title="Đã phân loại tự động bởi hệ thống"
        >
          {method === "RULE_BASED" ? (
            <Zap className="h-2.5 w-2.5 text-amber-500" />
          ) : (
            <Brain className="h-2.5 w-2.5 text-purple-500" />
          )}
          <span>Đã phân loại ({method === "RULE_BASED" ? "Rule" : "AI"})</span>
        </span>
      );
    }

    if (em.is_manually_classified || status === "MANUAL") {
      return (
        <span
          className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-400/40 font-semibold flex items-center gap-0.5"
          title="Đã phân loại thủ công"
        >
          <ShieldCheck className="h-2.5 w-2.5 text-indigo-500" />
          <span>Thủ công: {em.folder}</span>
        </span>
      );
    }

    if (status === "PENDING") {
      return (
        <span
          className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-400/30 font-medium flex items-center gap-1 animate-pulse"
          title="Đang xếp hàng chờ phân loại"
        >
          <RotateCw className="h-2.5 w-2.5 animate-spin text-amber-500" />
          <span>Chờ phân loại</span>
        </span>
      );
    }

    if (status === "FAILED") {
      return (
        <span
          className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-400/30 font-medium flex items-center gap-1"
          title="Phân loại thất bại"
        >
          <AlertCircle className="h-2.5 w-2.5 text-rose-500" />
          <span>Lỗi phân loại</span>
        </span>
      );
    }

    // Default: Chưa phân loại
    return (
      <span
        className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700 font-medium flex items-center gap-1"
        title="Email chưa được phân loại vào thư mục nào"
      >
        <Clock className="h-2.5 w-2.5 text-slate-400" />
        <span>Chưa phân loại</span>
      </span>
    );
  };

  const localFolders = availableFolders.filter(
    (name) => !userGmailLabels.includes(name) && !systemGmailLabels.includes(name)
  );
  const suggestedCount = emails.filter((e) => e.classification_status === "SUGGESTED").length;
  const pendingCount = emails.filter((e) => e.classification_status === "PENDING").length;
  const unclickedCount = emails.filter((e) => !clickedEmailIds.has(e.id)).length;
  const unclassifiedCount = emails.filter((e) => !isClassifiedEmail(e) && e.classification_status !== "PENDING").length;
  const classifiedCount = emails.filter((e) => isClassifiedEmail(e)).length;

  const filteredEmails = emails.filter((em) => {
    if (emailTab === "unclicked") return !clickedEmailIds.has(em.id);
    if (emailTab === "pending") return em.classification_status === "PENDING";
    if (emailTab === "unclassified") return !isClassifiedEmail(em) && em.classification_status !== "PENDING";
    if (emailTab === "classified") return isClassifiedEmail(em);
    return true;
  });

  if (isInitialLoading) {
    return <DashboardLoading message="Đang tải hộp thư…" />;
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/60 dark:border-white/10 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Mail className="h-5 w-5 text-rose-500" />
            <span>Hộp Thư & Hybrid Email Classification Agent</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Kết hợp Rule-based Agent (ưu tiên) & AI Semantic Agent (fallback) tự động phân loại thư mục chính xác.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOpenFolderRules(true)}
            className="rounded-xl gap-1.5 text-xs text-sky-600 dark:text-sky-400 border-sky-300 dark:border-sky-800 hover:bg-sky-50 dark:hover:bg-sky-950/50"
          >
            <FolderTree className="h-3.5 w-3.5" />
            <span>Quản Lý Folder & Rules</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setOpenPreviewModal(true)}
            className="rounded-xl gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 border-indigo-300 dark:border-indigo-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
            title="Thử nghiệm phân loại mẫu không ảnh hưởng CSDL"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            <span>Thử Nghiệm (Preview)</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setOpenLogsModal(true)}
            className="rounded-xl gap-1.5 text-xs text-slate-700 dark:text-slate-300"
            title="Xem lịch sử phân loại chi tiết"
          >
            <History className="h-3.5 w-3.5 text-slate-500" />
            <span>Lịch Sử Phân Loại</span>
          </Button>

          {onOpenDailyDigestModal && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenDailyDigestModal}
              className="rounded-xl gap-1.5 text-xs text-purple-600 dark:text-purple-400 border-purple-300 dark:border-purple-800 hover:bg-purple-50 dark:hover:bg-purple-950/50"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Báo Cáo Ngày (PDF)</span>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleTriggerPoll}
            disabled={isPolling}
            className="rounded-xl gap-1.5 text-xs text-slate-700 dark:text-slate-300"
          >
            <RotateCw className={`h-3.5 w-3.5 ${isPolling ? "animate-spin" : ""}`} />
            <span>Quét Ngầm Outbound</span>
          </Button>

          <Button
            size="sm"
            onClick={onOpenSendModal}
            className="bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white rounded-xl gap-1.5 shadow-md shadow-rose-500/25 border border-white/20 active:scale-[0.97]"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Soạn Thư Mới</span>
          </Button>
        </div>
      </div>

      {/* Suggested Emails Notification Banner */}
      {suggestedCount > 0 && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/15 border border-amber-400/40 flex items-center justify-between gap-3 text-xs shadow-glass-sm backdrop-blur-md">
          <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200">
            <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0" />
            <span>
              Có <strong>{suggestedCount}</strong> email cần bạn duyệt thư mục đề xuất.
            </span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const firstSuggested = emails.find((e) => e.classification_status === "SUGGESTED");
                if (firstSuggested) setSelectedEmail(firstSuggested);
              }}
              className="h-7 text-xs rounded-xl border-amber-400/50 bg-white/70 dark:bg-slate-900/70 text-amber-800 dark:text-amber-200"
            >
              Xem Email Đề Xuất
            </Button>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <Card className="rounded-2xl p-3.5 shadow-glass-sm">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">Nhãn / Thư mục:</span>
            <select
              value={folder}
              onChange={(e) => handleFolderChange(e.target.value)}
              className="bg-white/70 dark:bg-slate-900/70 border border-white/70 dark:border-white/10 rounded-xl px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200 backdrop-blur-md focus:outline-none focus:ring-1 focus:ring-rose-500 shadow-glass-sm"
            >
              <option value="ALL">📬 Tất cả thư mục</option>
              {userGmailLabels.length > 0 && (
                <optgroup label="🏷️ Nhãn Gmail người dùng">
                  {userGmailLabels.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </optgroup>
              )}
              {localFolders.length > 0 && (
                <optgroup label="Thư mục trong ứng dụng">
                  {localFolders.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </optgroup>
              )}
              {systemGmailLabels.length > 0 && (
                <optgroup label="📁 Hộp thư Gmail hệ thống">
                  {systemGmailLabels.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-[220px]">
            <span className="text-slate-500 font-medium">Whitelist:</span>
            <Input
              placeholder="boss@company.com, sv@student.edu.vn"
              value={whitelist}
              onChange={(e) => setWhitelist(e.target.value)}
              className="h-8 text-xs rounded-xl"
            />
          </div>

          <label
            className="flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300 select-none"
            title="Được tích: Quét tất cả email chưa đọc | Bỏ tích: Quét email chưa được hệ thống phân loại, bất kể trạng thái đọc"
          >
            <Checkbox checked={unreadOnly} onCheckedChange={(c) => setUnreadOnly(!!c)} />
            <span className="font-medium">Chỉ email chưa đọc</span>
          </label>

          <Button
            size="sm"
            variant="outline"
            onClick={handleRefreshEmails}
            disabled={isRefreshing}
            aria-busy={isRefreshing}
            className="rounded-xl gap-1.5 h-8 text-xs"
          >
            <RotateCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>{isRefreshing ? "Đang làm mới…" : "Làm mới"}</span>
          </Button>

          <Button
            size="sm"
            onClick={handleScanEmails}
            disabled={isScanning}
            className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl gap-1.5 h-8 text-xs shadow-md shadow-indigo-500/20 border border-white/20 active:scale-[0.97]"
            title={unreadOnly ? "Quét tất cả email chưa đọc từ hộp thư" : "Quét email chưa được hệ thống phân loại, bất kể trạng thái đọc"}
          >
            <Search className="h-3.5 w-3.5" />
            <span>{isScanning ? "Đang quét..." : "Quét Email"}</span>
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={handleReprocessAll}
            disabled={isReprocessing}
            className="rounded-xl gap-1.5 h-8 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900"
            title="Xử lý lại cả email đã được phân loại trong toàn bộ hệ thống"
          >
            <RotateCw className={`h-3.5 w-3.5 ${isReprocessing ? "animate-spin" : ""}`} />
            <span>Phân Loại Lại Toàn Bộ</span>
          </Button>
        </div>
      </Card>

      {/* 2-Column Email Reader */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Column: Email List (2 cols) */}
        <Card className="lg:col-span-2 rounded-2xl flex flex-col">
          <CardHeader className="pb-3 border-b border-white/60 dark:border-white/10">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-500 flex justify-between items-center">
              <span className="flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-emerald-500" />
                <span>Đã Lưu Trong CSDL</span>
              </span>
              <div className="flex items-center gap-2">
                {classificationStatus && classificationStatus.active_queue > 0 ? (
                  <span
                    className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/40 text-[10px] font-semibold animate-pulse"
                    title={`Hệ thống đang phân loại ngầm: ${classificationStatus.active_queue} email đang trong hàng đợi`}
                  >
                    <RotateCw className="h-2.5 w-2.5 animate-spin text-amber-500" />
                    <span>Đang phân loại ({classificationStatus.active_queue})</span>
                  </span>
                ) : (
                  classificationStatus && classificationStatus.classified_emails > 0 && (
                    <span
                      className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-400/30 text-[10px] font-medium"
                      title="Tất cả email trong hàng đợi đã được phân loại xong"
                    >
                      <Check className="h-2.5 w-2.5 text-emerald-500" />
                      <span>Đã phân loại {classificationStatus.classified_emails}/{classificationStatus.total_emails}</span>
                    </span>
                  )
                )}
                <Badge variant="outline" className="font-mono text-[10px]">
                  {emails.length} thư
                </Badge>
              </div>
            </CardTitle>
          </CardHeader>

          {/* 4 Phân loại nhanh: Tất cả / Chưa click (Mới) / Chưa phân loại / Đã phân loại */}
          <div className="flex items-center gap-1 px-3 py-2 border-b border-white/60 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] overflow-x-auto select-none">
            <button
              onClick={() => setEmailTab("all")}
              className={`px-2.5 py-1 rounded-lg transition-all text-xs font-medium flex items-center gap-1 ${
                emailTab === "all"
                  ? "bg-white dark:bg-slate-800 shadow-xs text-slate-900 dark:text-white font-bold border border-slate-200 dark:border-slate-700"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <span>Tất cả</span>
              <span className="font-mono text-[10px] opacity-75">({emails.length})</span>
            </button>
            <button
              onClick={() => setEmailTab("unclicked")}
              className={`px-2.5 py-1 rounded-lg transition-all text-xs font-medium flex items-center gap-1.5 ${
                emailTab === "unclicked"
                  ? "bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-800 shadow-xs"
                  : "text-slate-500 hover:text-blue-600"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
              <span>Chưa click</span>
              <span className="font-mono text-[10px] opacity-75">({unclickedCount})</span>
            </button>
            <button
              onClick={() => setEmailTab("pending")}
              className={`px-2.5 py-1 rounded-lg transition-all text-xs font-medium flex items-center gap-1.5 ${
                emailTab === "pending"
                  ? "bg-amber-500 text-white font-bold shadow-xs border border-amber-600"
                  : "text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40"
              }`}
              title="Xem các email đang trong hàng đợi xử lý phân loại"
            >
              <RotateCw className={`h-3 w-3 ${pendingCount > 0 ? "animate-spin text-amber-500" : ""}`} />
              <span>Đang phân loại</span>
              <span className="font-mono text-[10px] opacity-90">({pendingCount})</span>
            </button>
            <button
              onClick={() => setEmailTab("unclassified")}
              className={`px-2.5 py-1 rounded-lg transition-all text-xs font-medium flex items-center gap-1.5 ${
                emailTab === "unclassified"
                  ? "bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-800 shadow-xs"
                  : "text-slate-500 hover:text-amber-600"
              }`}
            >
              <Clock className="h-3 w-3 text-amber-500" />
              <span>Chưa phân loại</span>
              <span className="font-mono text-[10px] opacity-75">({unclassifiedCount})</span>
            </button>
            <button
              onClick={() => setEmailTab("classified")}
              className={`px-2.5 py-1 rounded-lg transition-all text-xs font-medium flex items-center gap-1.5 ${
                emailTab === "classified"
                  ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800 shadow-xs"
                  : "text-slate-500 hover:text-emerald-600"
              }`}
            >
              <Check className="h-3 w-3 text-emerald-500" />
              <span>Đã phân loại</span>
              <span className="font-mono text-[10px] opacity-75">({classifiedCount})</span>
            </button>
          </div>

          <CardContent className="p-3 space-y-2 max-h-[560px] overflow-y-auto flex-1">
            {filteredEmails.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                {emails.length === 0
                  ? 'Chưa có email nào trong thư mục này. Bấm "Quét Email" để bắt đầu.'
                  : 'Không có email nào thỏa mãn bộ lọc tab hiện tại.'}
              </div>
            ) : (
              <>
                {filteredEmails.map((em) => {
                  const isSelected = selectedEmail?.id === em.id;
                  const isClicked = clickedEmailIds.has(em.id);
                  const badgeInfo = getUrgencyBadge(em.urgency);
                  const hasPdf = em.pdf_filename || em.has_attachments;
                  const classificationBadge = getClassificationBadge(em);

                  const isPending = em.classification_status === "PENDING";

                  return (
                    <div
                      key={em.id}
                      onClick={() => handleSelectEmail(em)}
                      className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all duration-200 space-y-1.5 ${
                        isSelected
                          ? "bg-rose-500/15 border-rose-400/50 dark:bg-rose-950/60 dark:border-rose-900 shadow-glass-sm backdrop-blur-md border-l-4 border-l-rose-500"
                          : isPending
                          ? "bg-amber-500/10 dark:bg-amber-950/30 border-amber-400/70 border-l-4 border-l-amber-500 animate-pulse shadow-xs"
                          : !isClicked
                          ? "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 border-l-4 border-l-blue-600 dark:border-l-blue-500 hover:border-blue-400 shadow-xs"
                          : "bg-slate-50/60 dark:bg-slate-950/40 border-white/60 dark:border-white/10 hover:border-slate-300 opacity-85 hover:opacity-100"
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {/* Dot indicator cho Chưa click (chưa đọc) vs Đã click (đã đọc) */}
                          {!isClicked ? (
                            <span
                              className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0 animate-pulse"
                              title="Email chưa click xem (Chưa đọc)"
                            />
                          ) : (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 flex-shrink-0"
                              title="Email đã click xem (Đã đọc)"
                            />
                          )}
                          <span
                            className={`truncate max-w-[190px] ${
                              !isClicked
                                ? "font-bold text-slate-900 dark:text-white"
                                : "font-normal text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            {em.subject}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 flex-shrink-0">
                          {!isClicked && (
                            <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-400/30 uppercase tracking-wider">
                              Chưa xem
                            </span>
                          )}
                          <span
                            className={`text-[9px] px-2 py-0.5 rounded-full flex-shrink-0 ${badgeInfo.className}`}
                          >
                            {badgeInfo.text}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="truncate flex items-center gap-1 max-w-[150px]">
                          <User className="h-3 w-3 flex-shrink-0" />
                          <span className={`truncate ${!isClicked ? "font-semibold text-slate-700 dark:text-slate-200" : ""}`}>
                            {em.sender}
                          </span>
                        </span>

                        <div className="flex items-center gap-1 flex-shrink-0 flex-wrap justify-end">
                          {em.folder && em.folder !== "INBOX" && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-400/30">
                              {em.folder}
                            </span>
                          )}
                          {classificationBadge}
                          {hasPdf && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-400/30 flex items-center gap-0.5">
                              <FileText className="h-2.5 w-2.5 text-rose-500" />
                              <span>PDF</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </CardContent>
        </Card>

        {/* Right Column: Email Detail & Action Toolbar (3 cols) */}
        <Card className="lg:col-span-3 rounded-2xl">
          {selectedEmail ? (
            <>
              <CardHeader className="border-b border-white/60 dark:border-white/10 pb-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <CardTitle className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      {selectedEmail.subject}
                    </CardTitle>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <span>Người gửi:</span>
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                        {selectedEmail.sender}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span>{selectedEmail.received_time}</span>
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      {/* Trạng thái đã click / đã xem */}
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-400/30 flex items-center gap-1 font-medium">
                        <Eye className="h-3 w-3" />
                        <span>Đã xem</span>
                      </span>

                      {/* Trạng thái phân loại thư mục */}
                      {selectedEmail.classification_status === "PENDING" ? (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/40 font-bold flex items-center gap-1 animate-pulse">
                          <RotateCw className="h-2.5 w-2.5 animate-spin text-amber-500" />
                          <span>Đang phân loại...</span>
                        </span>
                      ) : isClassifiedEmail(selectedEmail) && selectedEmail.classification_status !== "SUGGESTED" ? (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 font-semibold flex items-center gap-1">
                          <Check className="h-3 w-3 text-emerald-500" />
                          <span>Đã phân loại: {selectedEmail.folder}</span>
                        </span>
                      ) : getClassificationBadge(selectedEmail)}

                      {selectedEmail.category && selectedEmail.category !== "Khác" && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-400/30">
                          {selectedEmail.category}
                        </span>
                      )}
                    </div>

                    <span
                      className={`text-[10px] px-2.5 py-0.5 rounded-full ${
                        getUrgencyBadge(selectedEmail.urgency).className
                      }`}
                    >
                      {getUrgencyBadge(selectedEmail.urgency).text}
                    </span>
                  </div>
                </div>

                {/* Banner thông báo khi email đang được phân loại ngầm */}
                {selectedEmail.classification_status === "PENDING" && (
                  <div className="mt-3 p-3.5 rounded-xl border border-amber-400/50 bg-amber-500/10 dark:bg-amber-950/40 flex items-center gap-3 animate-pulse">
                    <RotateCw className="h-4 w-4 animate-spin text-amber-500 flex-shrink-0" />
                    <div className="space-y-0.5 text-xs">
                      <p className="font-bold text-amber-800 dark:text-amber-200">
                        Email này đang trong hàng đợi phân loại...
                      </p>
                      <p className="text-[11px] text-amber-700 dark:text-amber-300">
                        Agent đang đối chiếu luật (Rule-based) và phân tích nội dung (AI Semantic). Kết quả phân loại thư mục sẽ tự động cập nhật ngay trên màn hình.
                      </p>
                    </div>
                  </div>
                )}

                {/* Folder suggestion awaiting confirmation */}
                {selectedEmail.classification_status === "SUGGESTED" && selectedEmail.suggested_folder && (
                  <div className="mt-3 p-3.5 rounded-xl border border-amber-400/50 bg-amber-500/10 dark:bg-amber-950/40 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200 font-semibold text-xs">
                        {selectedEmail.classification_method === "RULE_BASED" ? (
                          <Zap className="h-4 w-4 text-amber-500" />
                        ) : (
                          <Brain className="h-4 w-4 text-purple-500" />
                        )}
                        <span>Thư mục đề xuất</span>
                        <Badge className="font-bold bg-amber-600 text-white text-xs">
                          {selectedEmail.suggested_folder}
                        </Badge>
                        {selectedEmail.confidence_score && (
                          <span className="font-mono text-[10px] text-purple-600 dark:text-purple-400 font-bold">
                            ({Math.round(selectedEmail.confidence_score * 100)}% độ tin cậy)
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      Xác nhận để chuyển email vào thư mục đề xuất hoặc chọn thư mục khác.
                    </p>

                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        size="sm"
                        onClick={() => handleConfirmSuggestion(selectedEmail.id, true)}
                        className="h-7 text-xs rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white gap-1 shadow-sm"
                      >
                        <Check className="h-3 w-3" />
                        <span>Xác Nhận (Chuyển Sang {selectedEmail.suggested_folder})</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setOpenFeedbackModal(true)}
                        className="h-7 text-xs rounded-lg text-rose-600 border-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 gap-1"
                      >
                        <X className="h-3 w-3" />
                        <span>Từ Chối / Chọn Folder Khác</span>
                      </Button>
                    </div>
                  </div>
                )}

                {/* Attached PDF Summary Card if present */}
                {(selectedEmail.pdf_filename || selectedEmail.pdf_summary) && (
                  <div className="mt-3 p-3.5 rounded-xl border border-sky-400/40 bg-sky-500/10 dark:bg-sky-950/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sky-700 dark:text-sky-300 font-semibold text-xs">
                        <FileText className="h-4 w-4 text-rose-500" />
                        <span>Tệp PDF đính kèm:</span>
                        <span className="font-mono underline text-slate-900 dark:text-white">
                          {selectedEmail.pdf_filename || "tệp đính kèm.pdf"}
                        </span>
                      </div>
                      <Badge variant="outline" className="text-[9px] bg-sky-500/10 text-sky-600 dark:text-sky-300">
                        Đã tóm tắt bởi AI
                      </Badge>
                    </div>

                    <div className="text-xs text-slate-700 dark:text-slate-200 bg-white/60 dark:bg-slate-950/60 p-3 rounded-lg border border-sky-200 dark:border-sky-900/40 leading-relaxed max-h-44 overflow-y-auto">
                      <div className="prose prose-xs dark:prose-invert max-w-none [&_ul]:list-disc [&_ul]:pl-4 [&_li]:my-0.5 [&_strong]:text-slate-900 dark:[&_strong]:text-white">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {selectedEmail.pdf_summary || "Đã trích xuất tệp PDF."}
                        </ReactMarkdown>
                      </div>
                    </div>
                  </div>
                )}

                {/* Hybrid Classification Control Toolbar */}
                <div className="mt-3 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-white/60 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                      <FolderInput className="h-3.5 w-3.5 text-sky-500" />
                      <span>Đổi thư mục:</span>
                    </span>
                    <select
                      value={selectedEmail.folder || "INBOX"}
                      onChange={(e) => handleMoveFolder(e.target.value)}
                      className="bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-0.5 text-xs text-slate-800 dark:text-slate-200 font-medium"
                    >
                      {userGmailLabels.length > 0 && (
                        <optgroup label="🏷️ Nhãn Gmail người dùng">
                          {userGmailLabels.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {localFolders.length > 0 && (
                        <optgroup label="Thư mục trong ứng dụng">
                          {localFolders.map((name) => (
                            <option key={name} value={name}>{name}</option>
                          ))}
                        </optgroup>
                      )}
                      {systemGmailLabels.length > 0 && (
                        <optgroup label="📁 Thư mục hệ thống">
                          {systemGmailLabels.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleClassifyEmail}
                      disabled={isClassifying}
                      className="h-7 text-xs rounded-lg gap-1 text-indigo-600 dark:text-indigo-400 border-indigo-300 dark:border-indigo-800 hover:bg-indigo-50"
                      title="Chạy lại logic Hybrid Classification cho email này"
                    >
                      <Sparkles className={`h-3 w-3 ${isClassifying ? "animate-spin" : ""}`} />
                      <span>{isClassifying ? "Đang xử lý..." : "⚡ Phân Loại Lại"}</span>
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setOpenLogsModal(true)}
                      className="h-7 text-xs rounded-lg gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900"
                      title="Xem lịch sử phân loại của email"
                    >
                      <History className="h-3 w-3" />
                      <span>Lịch Sử</span>
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setOpenFeedbackModal(true)}
                      className="h-7 text-xs rounded-lg gap-1 text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-800 hover:bg-amber-50"
                      title="Báo sai thư mục để AI học từ phản hồi"
                    >
                      <MessageSquareWarning className="h-3 w-3" />
                      <span>Báo Sai</span>
                    </Button>
                  </div>
                </div>

                {/* 4 Quick Action Triggers */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/60 dark:border-white/10">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleSaveAsTask}
                    className="gap-1.5 text-xs rounded-xl text-sky-600 hover:text-sky-700 dark:text-sky-400"
                    title="Lưu thành công việc vào CSDL Tasks"
                  >
                    <CheckSquare className="h-3.5 w-3.5 text-sky-500" />
                    <span>📌 Tạo Việc (Task)</span>
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      onQuickPrompt(
                        `Tóm tắt chi tiết email sau và đưa ra hành động cần làm:\nTiêu đề: ${selectedEmail.subject}\nNội dung: ${selectedEmail.summary}`
                      )
                    }
                    className="gap-1.5 text-xs rounded-xl text-indigo-600 hover:text-indigo-700"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                    <span>📝 Tóm Tắt AI</span>
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      onQuickPrompt(
                        `Lên lịch cuộc họp từ email '${selectedEmail.subject}': ${selectedEmail.calendar_hint || selectedEmail.summary}`
                      )
                    }
                    className="gap-1.5 text-xs rounded-xl text-emerald-600 hover:text-emerald-700"
                  >
                    <CalendarPlus className="h-3.5 w-3.5 text-emerald-500" />
                    <span>📅 Tạo Lịch</span>
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      onQuickPrompt(
                        `Đề xuất ma trận giải pháp xử lý sự cố nêu trong email: ${selectedEmail.issue_description || selectedEmail.subject}`
                      )
                    }
                    className="gap-1.5 text-xs rounded-xl text-amber-600 hover:text-amber-700"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                    <span>💡 Đề Xuất Sự Cố</span>
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="pt-4 space-y-3">
                <div className="flex items-center justify-between border-b border-white/60 dark:border-white/10 pb-2">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Nội Dung Thư & Phân Tích:
                    </p>
                    <Badge variant="outline" className="text-[10px] font-normal text-indigo-500 border-indigo-400/30">
                      {viewMode === "preview" ? "Định dạng Xem Trước (Preview)" : "Mã Nguồn Thô (Raw MD)"}
                    </Badge>
                  </div>

                  {/* Switcher: Preview vs Raw Code */}
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setViewMode("preview")}
                      className={`px-2 py-0.5 rounded-md transition font-medium flex items-center gap-1 ${
                        viewMode === "preview"
                          ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                          : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      }`}
                    >
                      <Eye className="h-3 w-3" />
                      <span>Xem trước</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("raw")}
                      className={`px-2 py-0.5 rounded-md transition font-medium flex items-center gap-1 ${
                        viewMode === "raw"
                          ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                          : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      }`}
                    >
                      <Code className="h-3 w-3" />
                      <span>Mã thô</span>
                    </button>
                  </div>
                </div>

                {viewMode === "preview" ? (
                  <div className="bg-white/60 dark:bg-slate-950/60 backdrop-blur-md p-4 rounded-xl border border-white/60 dark:border-white/10 text-xs text-slate-800 dark:text-slate-200 leading-relaxed min-h-[220px] max-h-[520px] overflow-y-auto">
                    <div className="prose prose-xs dark:prose-invert max-w-none space-y-2 [&_h1]:text-sm [&_h1]:font-bold [&_h2]:text-xs [&_h2]:font-bold [&_h3]:text-xs [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_li]:my-0.5 [&_p]:my-1.5 [&_strong]:text-slate-900 dark:[&_strong]:text-white [&_table]:border-collapse [&_th]:border [&_th]:border-slate-300 dark:[&_th]:border-slate-700 [&_th]:p-1.5 [&_td]:border [&_td]:border-slate-300 dark:[&_td]:border-slate-700 [&_td]:p-1.5 [&_blockquote]:border-l-2 [&_blockquote]:border-indigo-400 [&_blockquote]:pl-3 [&_blockquote]:italic [&_code]:bg-slate-100 dark:[&_code]:bg-slate-900 [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {selectedEmail.summary}
                      </ReactMarkdown>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-[11px] text-slate-300 leading-relaxed whitespace-pre-wrap min-h-[220px] max-h-[520px] overflow-y-auto">
                    {selectedEmail.summary}
                  </div>
                )}
              </CardContent>
            </>
          ) : (
            <div className="p-16 text-center text-slate-400 space-y-2">
              <InboxIcon className="h-10 w-10 mx-auto text-slate-300 dark:text-slate-700" />
              <p className="text-xs">Chọn một email bên trái để xem nội dung chi tiết.</p>
            </div>
          )}
        </Card>
      </div>

      {/* Modals */}
      <FolderRulesModal open={openFolderRules} onOpenChange={setOpenFolderRules} onSuccess={loadFolders} />

      <ClassificationLogsModal
        open={openLogsModal}
        onOpenChange={setOpenLogsModal}
        emailId={selectedEmail?.id}
        emailSubject={selectedEmail?.subject}
        sender={selectedEmail?.sender || (selectedEmail?.sender_name ? `${selectedEmail.sender_name} <${selectedEmail.sender_email}>` : selectedEmail?.sender_email)}
      />

      {selectedEmail && (
        <ClassificationFeedbackModal
          open={openFeedbackModal}
          onOpenChange={setOpenFeedbackModal}
          emailId={selectedEmail.id}
          emailSubject={selectedEmail.subject}
          currentFolder={selectedEmail.folder || "INBOX"}
          suggestedFolder={selectedEmail.suggested_folder}
          availableFolders={availableFolders}
          onSuccess={() => {
            loadFolders();
            loadSavedEmailsFromDB();
          }}
        />
      )}

      <ClassificationPreviewModal
        open={openPreviewModal}
        onOpenChange={setOpenPreviewModal}
        initialSender={selectedEmail?.sender_email}
        initialSubject={selectedEmail?.subject}
        initialBody={selectedEmail?.summary}
      />
    </div>
  );
}
