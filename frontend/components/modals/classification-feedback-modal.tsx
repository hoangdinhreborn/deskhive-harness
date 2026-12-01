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
import { MessageSquareWarning, Sparkles, Folder } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";

interface ClassificationFeedbackModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  emailId: string;
  emailSubject: string;
  currentFolder: string;
  suggestedFolder?: string | null;
  availableFolders: string[];
  onSuccess?: (newFolder: string) => void;
}

export function ClassificationFeedbackModal({
  open,
  onOpenChange,
  emailId,
  emailSubject,
  currentFolder,
  suggestedFolder,
  availableFolders,
  onSuccess,
}: ClassificationFeedbackModalProps) {
  const [selectedFolder, setSelectedFolder] = useState<string>("");
  const [customFolder, setCustomFolder] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalFolder = customFolder.trim() || selectedFolder.trim();
    if (!finalFolder) {
      toast.warning("Vui lòng chọn hoặc nhập thư mục đúng!");
      return;
    }

    setIsSubmitting(true);
    try {
      await api.submitClassificationFeedback({
        email_id: emailId,
        predicted_folder: suggestedFolder || currentFolder,
        corrected_folder: finalFolder,
        feedback_type: "WRONG_FOLDER",
      });

      toast.success(`Đã cập nhật email vào thư mục "${finalFolder}" và ghi nhận phản hồi cho AI!`);
      onOpenChange(false);
      if (onSuccess) onSuccess(finalFolder);
    } catch (e: any) {
      toast.error(e.message || "Lỗi gửi phản hồi");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-6 rounded-2xl shadow-glass-lg">
        <DialogHeader className="border-b border-white/60 dark:border-white/10 pb-3">
          <DialogTitle className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquareWarning className="h-5 w-5 text-amber-500" />
            <span>Phản Hồi Phân Loại Sai (Feedback)</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
            Giúp AI học từ phản hồi thực tế để phân loại chính xác hơn trong các lần tiếp theo.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
              {emailSubject || "(Không có tiêu đề)"}
            </div>
            <div className="text-slate-500 flex items-center gap-1.5">
              <span>Thư mục hiện tại:</span>
              <span className="font-bold text-rose-500">{currentFolder || "INBOX"}</span>
            </div>
            {suggestedFolder && <div className="text-slate-500">Thư mục đề xuất: {suggestedFolder}</div>}
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Chọn thư mục đúng:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {availableFolders
                .filter((f) => f !== currentFolder && f !== "ALL")
                .map((f) => (
                  <button
                    type="button"
                    key={f}
                    onClick={() => {
                      setSelectedFolder(f);
                      setCustomFolder("");
                    }}
                    className={`p-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition ${
                      selectedFolder === f && !customFolder
                        ? "bg-sky-500/15 border-sky-400 text-sky-600 dark:text-sky-300"
                        : "bg-white/60 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-sky-300"
                    }`}
                  >
                    <Folder className="h-3.5 w-3.5 text-sky-500 flex-shrink-0" />
                    <span className="truncate">{f}</span>
                  </button>
                ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
              Hoặc nhập tên thư mục khác:
            </label>
            <Input
              placeholder="VD: Tuyển dụng, Tài chính, Dự án..."
              value={customFolder}
              onChange={(e) => {
                setCustomFolder(e.target.value);
                setSelectedFolder("");
              }}
              className="h-8 text-xs rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-white/60 dark:border-white/10">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 text-xs rounded-xl"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting || (!selectedFolder && !customFolder.trim())}
              className="h-8 text-xs rounded-xl bg-sky-600 hover:bg-sky-500 text-white gap-1.5 shadow-sm"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isSubmitting ? "Đang gửi..." : "Lưu & Chuyển Folder"}</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

