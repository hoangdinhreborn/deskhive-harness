"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { FlaskConical, Sparkles, Brain, Zap, Clock, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";

interface ClassificationPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialSender?: string;
  initialSubject?: string;
  initialBody?: string;
}

export function ClassificationPreviewModal({
  open,
  onOpenChange,
  initialSender,
  initialSubject,
  initialBody,
}: ClassificationPreviewModalProps) {
  const [sender, setSender] = useState(initialSender || "");
  const [subject, setSubject] = useState(initialSubject || "");
  const [body, setBody] = useState(initialBody || "");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() && !body.trim() && !sender.trim()) {
      toast.warning("Vui lòng nhập ít nhất người gửi, tiêu đề hoặc nội dung!");
      return;
    }

    setIsLoading(true);
    setResult(null);
    try {
      const res = await api.previewClassification({
        sender_email: sender.trim(),
        subject: subject.trim(),
        body: body.trim(),
      });
      setResult(res);
      toast.success("Đã hoàn thành kiểm tra phân loại thử nghiệm!");
    } catch (e: any) {
      toast.error(e.message || "Lỗi kiểm tra phân loại");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] flex flex-col p-6 rounded-2xl shadow-glass-lg">
        <DialogHeader className="border-b border-white/60 dark:border-white/10 pb-3">
          <DialogTitle className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-indigo-500" />
            <span>Thử Nghiệm Phân Loại (Classification Preview)</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
            Mô phỏng quyết định của Rule-based Agent và AI Agent mà không lưu dữ liệu vào CSDL.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 py-2 pr-1">
          <form onSubmit={handleTest} className="space-y-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Người gửi (From):
              </label>
              <Input
                placeholder="VD: hr@company.com, careers@techcorp.vn"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                className="h-8 text-xs rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Tiêu đề email (Subject):
              </label>
              <Input
                placeholder="VD: Next step in your application - Interview Invitation"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="h-8 text-xs rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Nội dung email (Body snippet):
              </label>
              <textarea
                rows={3}
                placeholder="VD: We would like to invite you for an interview meeting tomorrow..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={isLoading}
                className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs h-8 gap-1.5 shadow-sm"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isLoading ? "Đang phân tích..." : "Chạy Thử Nghiệm Phân Loại"}</span>
              </Button>
            </div>
          </form>

          {/* Test Results Card */}
          {result && (
            <div className="p-4 rounded-xl border border-indigo-400/40 bg-indigo-50/60 dark:bg-indigo-950/40 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-indigo-200 dark:border-indigo-900/50 pb-2">
                <span className="font-bold text-indigo-900 dark:text-indigo-200 uppercase tracking-wider text-[11px]">
                  Kết Quả Dự Đoán Của Hệ Thống
                </span>
                <span className="text-[10px] text-slate-500 flex items-center gap-1 font-mono">
                  <Clock className="h-3 w-3" />
                  <span>{result.processing_time_ms}ms</span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-indigo-100 dark:border-indigo-900/40 space-y-1">
                  <span className="text-slate-500 block text-[10px]">Cơ chế quyết định:</span>
                  <div className="flex items-center gap-1 font-bold">
                    {result.method === "RULE_BASED" ? (
                      <span className="text-amber-600 flex items-center gap-1">
                        <Zap className="h-3.5 w-3.5" /> Rule-based Agent
                      </span>
                    ) : (
                      <span className="text-purple-600 flex items-center gap-1">
                        <Brain className="h-3.5 w-3.5" /> AI Semantic Agent
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-indigo-100 dark:border-indigo-900/40 space-y-1">
                  <span className="text-slate-500 block text-[10px]">Thư mục đích:</span>
                  <Badge className="font-bold text-xs bg-indigo-600 text-white">
                    {result.folder || "INBOX"}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="space-y-0.5">
                  <span className="text-slate-500 text-[10px]">Trạng thái:</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    {result.status}
                  </div>
                </div>

                <div className="space-y-0.5">
                  <span className="text-slate-500 text-[10px]">Độ tin cậy (Confidence):</span>
                  <div className="font-mono font-bold text-purple-600 dark:text-purple-400">
                    {result.confidence != null ? `${Math.round(result.confidence * 100)}%` : "N/A"}
                  </div>
                </div>
              </div>

              {result.reason && (
                <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-indigo-100 dark:border-indigo-900/40 text-[11px] text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-slate-500">Lý do phân loại:</span> {result.reason}
                </div>
              )}

              {result.detected_intent && (
                <div className="text-[10px] text-indigo-700 dark:text-indigo-300 font-medium">
                  <span>Ý định nhận diện:</span> {result.detected_intent}
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

