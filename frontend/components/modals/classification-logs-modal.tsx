"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  History,
  Clock,
  ArrowRight,
  ShieldCheck,
  Brain,
  Zap,
  RefreshCw,
  Mail,
  User,
  Tag,
  CheckCircle2,
} from "lucide-react";
import { ClassificationLog } from "@/types";
import { api } from "@/lib/api";
import { toast } from "sonner";

interface ClassificationLogsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  emailId?: string;
  emailSubject?: string;
  sender?: string;
}

export function ClassificationLogsModal({
  open,
  onOpenChange,
  emailId,
  emailSubject,
  sender,
}: ClassificationLogsModalProps) {
  const [logs, setLogs] = useState<ClassificationLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const res = await api.getClassificationLogs(emailId || undefined, 50);
      setLogs(res.items || []);
    } catch (e: any) {
      toast.error(e.message || "Lỗi tải lịch sử phân loại");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchLogs();
    }
  }, [open, emailId]);

  const getMethodBadge = (method?: string) => {
    switch (method) {
      case "RULE_BASED":
        return (
          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold border border-amber-400/30">
            <Zap className="h-3 w-3 text-amber-500" />
            <span>Rule-based (Quy tắc)</span>
          </span>
        );
      case "AI_BASED":
        return (
          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-700 dark:text-purple-300 font-semibold border border-purple-400/30">
            <Brain className="h-3 w-3 text-purple-500" />
            <span>AI Agent (Semantic)</span>
          </span>
        );
      case "MANUAL":
        return (
          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 font-semibold border border-sky-400/30">
            <ShieldCheck className="h-3 w-3 text-sky-500" />
            <span>Thủ công (User)</span>
          </span>
        );
      default:
        return (
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-300 dark:border-slate-700">
            {method || "Khác"}
          </span>
        );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "CLASSIFIED":
        return (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-400/30">
            Đã phân loại
          </span>
        );
      case "SUGGESTED":
        return (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold border border-amber-400/30">
            Đề xuất duyệt
          </span>
        );
      case "UNCLASSIFIED":
        return (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-300 dark:border-slate-700">
            Chưa phân loại
          </span>
        );
      case "FAILED":
        return (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold border border-rose-400/30">
            Thất bại
          </span>
        );
      case "MANUAL":
        return (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-semibold border border-indigo-400/30">
            Người dùng chỉ định
          </span>
        );
      default:
        return (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
            {status}
          </span>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-6 rounded-2xl shadow-glass-lg">
        <DialogHeader className="border-b border-white/60 dark:border-white/10 pb-3">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <History className="h-5 w-5 text-indigo-500" />
              <span>Lịch Sử Phân Loại Email (Classification Logs)</span>
            </DialogTitle>
            <Button
              size="sm"
              variant="ghost"
              onClick={fetchLogs}
              disabled={isLoading}
              className="h-7 text-xs rounded-lg gap-1 text-slate-500 hover:text-slate-800"
            >
              <RefreshCw className={`h-3 w-3 ${isLoading ? "animate-spin" : ""}`} />
              <span>Làm mới</span>
            </Button>
          </div>
          <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {emailId
              ? "Toàn bộ lịch sử quyết định phân loại cho email đang chọn."
              : "Toàn bộ lịch sử các tác tử phân loại Rule-based và AI Agent trong hệ thống."}
          </DialogDescription>

          {/* Current Email Info Banner if filtered by email */}
          {(emailSubject || sender || emailId) && (
            <div className="mt-2.5 p-2.5 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/40 rounded-xl space-y-1 text-xs">
              {emailSubject && (
                <div className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100 truncate">
                  <Mail className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span className="font-semibold text-slate-600 dark:text-slate-300 shrink-0">Tiêu đề:</span>
                  <span className="truncate">{emailSubject}</span>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                {sender && (
                  <div className="flex items-center gap-1.5 truncate">
                    <User className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="font-semibold shrink-0">Người gửi:</span>
                    <span className="truncate font-mono">{sender}</span>
                  </div>
                )}
                {emailId && (
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                    <Tag className="h-3 w-3" />
                    <span>ID: {emailId}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-3 py-2 pr-1">
          {isLoading ? (
            <div className="p-8 text-center text-xs text-slate-400">Đang tải lịch sử...</div>
          ) : logs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 border border-dashed rounded-xl">
              Chưa có bản ghi phân loại nào cho email này.
            </div>
          ) : (
            <div className="space-y-3">
              {logs.map((log) => {
                const displaySubject = log.email_subject || emailSubject || "(Không có tiêu đề)";
                const displaySender = log.sender || log.sender_email || sender || "Người gửi không xác định";

                return (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-xl border border-white/60 dark:border-white/10 bg-white/70 dark:bg-slate-900/70 shadow-sm space-y-2.5 text-xs"
                  >
                    {/* Top status bar: Method, status, confidence, time */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2 flex-wrap">
                        {getMethodBadge(log.method)}
                        {getStatusBadge(log.status)}
                        {log.confidence != null && (
                          <span className="text-[10px] font-mono font-bold text-purple-700 dark:text-purple-300 bg-purple-100/70 dark:bg-purple-950/60 px-2 py-0.5 rounded-md border border-purple-300/40">
                            {Math.round(log.confidence * 100)}% độ tin cậy
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                        <Clock className="h-3 w-3" />
                        <span>{log.created_at ? new Date(log.created_at).toLocaleString("vi-VN") : "N/A"}</span>
                        {log.processing_time_ms ? ` (${log.processing_time_ms}ms)` : ""}
                      </div>
                    </div>

                    {/* Email Details Card: Subject & Sender */}
                    <div className="bg-slate-50/80 dark:bg-slate-950/50 p-2.5 rounded-lg border border-slate-200/60 dark:border-slate-800/60 space-y-1">
                      <div className="flex items-start gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                        <Mail className="h-3.5 w-3.5 text-indigo-500 shrink-0 mt-0.5" />
                        <div className="truncate">
                          <span className="text-slate-500 font-semibold text-[11px] mr-1">Tiêu đề:</span>
                          <span className="text-slate-800 dark:text-slate-200 font-semibold" title={displaySubject}>
                            {displaySubject}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-0.5">
                        <div className="flex items-center gap-1.5 truncate">
                          <User className="h-3 w-3 text-emerald-500 shrink-0" />
                          <span className="font-semibold shrink-0">Người gửi:</span>
                          <span className="truncate text-slate-700 dark:text-slate-300 font-mono text-[10px]" title={displaySender}>
                            {displaySender}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono shrink-0">
                          <Tag className="h-2.5 w-2.5" />
                          <span>ID: {log.email_id.length > 20 ? log.email_id.substring(0, 20) + "..." : log.email_id}</span>
                        </div>
                      </div>
                    </div>

                    {/* Destination Folder */}
                    <div className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200">
                      <span className="font-semibold text-slate-500">Thư mục:</span>
                      {log.previous_folder && log.target_folder && log.previous_folder !== log.target_folder ? (
                        <div className="flex items-center gap-1.5">
                          <Badge variant="outline" className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-normal">
                            {log.previous_folder}
                          </Badge>
                          <ArrowRight className="h-3 w-3 text-slate-400" />
                          <Badge variant="outline" className="text-[10px] font-bold text-sky-600 dark:text-sky-400 border-sky-400/40 bg-sky-50 dark:bg-sky-950/30">
                            {log.target_folder}
                          </Badge>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <Badge variant="outline" className="text-[10px] font-bold text-sky-600 dark:text-sky-400 border-sky-400/40 bg-sky-50 dark:bg-sky-950/30">
                            {log.target_folder || log.previous_folder || "INBOX"}
                          </Badge>
                          <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                            (Đã ở thư mục này)
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Reason & Intent */}
                    {log.reason && (
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-100/60 dark:bg-slate-800/40 p-2 rounded-lg border border-slate-200/50 dark:border-slate-800/50 leading-relaxed">
                        <span className="font-semibold text-slate-500">Lý do:</span> {log.reason}
                      </div>
                    )}

                    {log.detected_intent && (
                      <div className="text-[11px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-medium">
                        <span className="font-semibold">Ý định nhận diện:</span>
                        <span>{log.detected_intent}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
