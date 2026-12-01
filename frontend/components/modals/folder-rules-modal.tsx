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
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  FolderTree,
  Trash2,
  Plus,
  Sparkles,
  Cloud,
  Brain,
  Zap,
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  Edit3,
  ListFilter,
  ArrowLeft,
} from "lucide-react";
import { EmailFolderRule } from "@/types";
import { api } from "@/lib/api";
import { toast } from "sonner";

interface FolderRulesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const RULE_OPERATORS = ["OR", "AND"] as const;

export function FolderRulesModal({ open, onOpenChange, onSuccess }: FolderRulesModalProps) {
  const [activeTab, setActiveTab] = useState<"list" | "create">("list");
  const [rules, setRules] = useState<EmailFolderRule[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSyncingGmail, setIsSyncingGmail] = useState(false);
  const [isImportingGmail, setIsImportingGmail] = useState(false);
  const [gmailStatus, setGmailStatus] = useState<any>(null);
  const [gmailLabels, setGmailLabels] = useState<string[]>([]);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);

  // Form states
  const [folderName, setFolderName] = useState("");
  const [description, setDescription] = useState("");
  const [keywords, setKeywords] = useState("");
  const [senders, setSenders] = useState("");
  const [color, setColor] = useState("#3B82F6");
  const [autoGmail, setAutoGmail] = useState(true);
  // Hybrid classification
  const [priority, setPriority] = useState(0);
  const [ruleOperator, setRuleOperator] = useState<"OR" | "AND">("OR");
  const [ruleEnabled, setRuleEnabled] = useState(true);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [autoClassify, setAutoClassify] = useState(true);

  const loadRules = async () => {
    setIsLoading(true);
    try {
      const [data, gStatus, labelData] = await Promise.all([
        api.listFolderRules(),
        api.getGmailStatus().catch(() => null),
        api.getEmailLabels().catch(() => null),
      ]);
      setRules(data || []);
      setGmailStatus(gStatus);
      if (labelData) {
        const uLabels = labelData.user_labels || [];
        setGmailLabels(uLabels);
      }
    } catch (e: any) {
      toast.error(e.message || "Lỗi tải danh sách luật");
    } finally {
      setIsLoading(false);
    }
  };

  const handleImportGmail = async () => {
    setIsImportingGmail(true);
    try {
      const res = await api.importGmailLabels();
      toast.success(res.message || "Đã nhập nhãn từ Gmail!");
      await loadRules();
      onSuccess?.();
    } catch (e: any) {
      toast.error(e.message || "Lỗi nhập nhãn từ Gmail");
    } finally {
      setIsImportingGmail(false);
    }
  };

  const handleSyncGmail = async () => {
    setIsSyncingGmail(true);
    try {
      const res = await api.syncGmailFolders();
      toast.success(res.message || "Đã đồng bộ nhãn lên Gmail thành công!");
      await loadRules();
      onSuccess?.();
    } catch (e: any) {
      toast.error(e.message || "Lỗi đồng bộ nhãn Gmail");
    } finally {
      setIsSyncingGmail(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadRules();
      setActiveTab("list");
      resetForm();
    }
  }, [open]);

  const resetForm = () => {
    setEditingRuleId(null);
    setFolderName("");
    setDescription("");
    setKeywords("");
    setSenders("");
    setColor("#3B82F6");
    setAutoGmail(true);
    setPriority(0);
    setRuleOperator("OR");
    setRuleEnabled(true);
    setAiEnabled(true);
    setAutoClassify(true);
  };

  const handleEditRule = (r: EmailFolderRule) => {
    setEditingRuleId(r.id);
    setFolderName(r.folder_name);
    setDescription(r.description || "");
    setKeywords((r.keywords || []).join(", "));
    setSenders((r.senders || []).join(", "));
    setColor(r.color || "#3B82F6");
    setAutoGmail(r.auto_apply_gmail_label !== false);
    setPriority(r.priority || 0);
    setRuleOperator(r.rule_operator || "OR");
    setRuleEnabled(r.rule_enabled !== false);
    setAiEnabled(r.ai_enabled !== false);
    setAutoClassify(r.auto_classify !== false);
    setActiveTab("create");
  };

  const handleSubmitRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim()) {
      toast.warning("Vui lòng nhập tên thư mục!");
      return;
    }

    setIsSubmitting(true);
    try {
      const kwList = keywords
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const senderList = senders
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      await api.createFolderRule({
        folder_name: folderName.trim(),
        description: description.trim(),
        keywords: kwList,
        senders: senderList,
        color,
        auto_apply_gmail_label: autoGmail,
        priority,
        rule_operator: ruleOperator,
        rule_enabled: ruleEnabled,
        ai_enabled: aiEnabled,
        auto_classify: autoClassify,
      });

      toast.success(
        editingRuleId
          ? `Đã cập nhật luật phân loại cho "${folderName.trim()}"!`
          : `Đã lưu luật phân loại mới cho "${folderName.trim()}"!`
      );
      resetForm();
      await loadRules();
      setActiveTab("list");
      if (onSuccess) onSuccess();
    } catch (e: any) {
      toast.error(e.message || "Lỗi lưu luật");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRule = async (ruleId: string, name: string) => {
    if (!confirm(`Bạn có chắc muốn xóa luật cho thư mục "${name}"?`)) return;
    try {
      await api.deleteFolderRule(ruleId);
      toast.success(`Đã xóa luật "${name}"!`);
      await loadRules();
      if (onSuccess) onSuccess();
    } catch (e: any) {
      toast.error(e.message || "Lỗi xóa luật");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-6 rounded-2xl shadow-glass-lg">
        <DialogHeader className="border-b border-white/60 dark:border-white/10 pb-3">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FolderTree className="h-5 w-5 text-sky-500" />
              <span>Quản Lý Thư Mục & Luật Phân Loại (Hybrid Agent)</span>
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
            Tự động phân loại email vào thư mục / nhãn Gmail bằng Rule-based và AI Semantic Agent.
          </DialogDescription>

          {/* Cảnh báo thiếu quyền gmail.modify nếu có */}
          {gmailStatus?.authenticated && !gmailStatus?.has_modify_scope && (
            <div className="mt-2.5 p-2.5 rounded-xl border border-amber-300/40 bg-amber-500/10 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Tài khoản Gmail ({gmailStatus.email || "đã kết nối"}) chưa cấp quyền quản lý nhãn (<code>gmail.modify</code>):
                </p>
                <p className="text-[11px] text-amber-700 dark:text-amber-300">
                  Google yêu cầu quyền <code>gmail.modify</code> để tự động tạo nhãn thư mục và gán email vào nhãn trên Gmail.
                  Vui lòng chạy lệnh sau trên terminal để mở trình duyệt cấp quyền một lần:
                </p>
                <code className="block bg-black/10 dark:bg-black/30 p-1.5 rounded text-[11px] font-mono select-all">
                  cd backend && .venv/bin/python scripts/smoke_test_gmail_send.py --auth-only
                </code>
              </div>
            </div>
          )}
        </DialogHeader>

        {/* Tab Switcher: Danh sách vs Tạo mới */}
        <Tabs
          value={activeTab}
          onValueChange={(val) => {
            if (val === "create" && activeTab !== "create" && !editingRuleId) {
              resetForm();
            }
            setActiveTab(val as "list" | "create");
          }}
          className="flex-1 flex flex-col min-h-0 pt-2"
        >
          <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800/60 pb-2">
            <TabsList className="grid grid-cols-2 w-64 h-8 bg-slate-100/80 dark:bg-slate-800/80">
              <TabsTrigger value="list" className="gap-1.5 text-xs font-medium">
                <ListFilter className="h-3.5 w-3.5" />
                <span>Danh Sách ({rules.length})</span>
              </TabsTrigger>
              <TabsTrigger value="create" className="gap-1.5 text-xs font-medium">
                {editingRuleId ? <Edit3 className="h-3.5 w-3.5 text-amber-500" /> : <Plus className="h-3.5 w-3.5" />}
                <span>{editingRuleId ? "Sửa Luật" : "Tạo Mới"}</span>
              </TabsTrigger>
            </TabsList>

            {activeTab === "list" && (
              <Button
                size="sm"
                onClick={() => {
                  resetForm();
                  setActiveTab("create");
                }}
                className="h-8 text-xs rounded-xl bg-sky-600 hover:bg-sky-500 text-white gap-1 shadow-sm"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm Thư Mục Mới</span>
              </Button>
            )}
          </div>

          {/* TAB 1: DANH SÁCH LUẬT */}
          <TabsContent value="list" className="flex-1 overflow-y-auto space-y-3 mt-3 pr-1">
            <div className="flex items-center justify-between flex-wrap gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500 font-medium">
                Tổng cộng <strong>{rules.length}</strong> thư mục / luật phân loại đang hoạt động:
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleImportGmail}
                  disabled={isImportingGmail || !gmailStatus?.authenticated}
                  className="h-7 text-xs rounded-lg gap-1 border-indigo-300/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30"
                  title="Tự động lấy toàn bộ nhãn người dùng tạo trên Gmail và lưu vào luật phân loại"
                >
                  <Cloud className={`h-3 w-3 ${isImportingGmail ? "animate-spin" : ""}`} />
                  <span>Nhập nhãn từ Gmail</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSyncGmail}
                  disabled={isSyncingGmail}
                  className="h-7 text-xs rounded-lg gap-1 border-sky-300/50 text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/30"
                  title="Tạo các nhãn trong luật phân loại lên tài khoản Gmail"
                >
                  <RefreshCw className={`h-3 w-3 ${isSyncingGmail ? "animate-spin" : ""}`} />
                  <span>Đồng bộ nhãn Gmail</span>
                </Button>
              </div>
            </div>

            {isLoading ? (
              <div className="p-8 text-center text-xs text-slate-400">Đang tải danh sách luật...</div>
            ) : rules.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 border border-dashed rounded-xl space-y-2">
                <p>Chưa có luật phân loại nào được cấu hình.</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    resetForm();
                    setActiveTab("create");
                  }}
                  className="h-7 text-xs rounded-lg gap-1 text-sky-600"
                >
                  <Plus className="h-3 w-3" />
                  <span>Tạo luật đầu tiên ngay</span>
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {rules.map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-xl border border-white/60 dark:border-white/10 bg-white/70 dark:bg-slate-900/70 shadow-sm flex items-start justify-between gap-3 text-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          style={{
                            backgroundColor: `${r.color}20`,
                            color: r.color,
                            borderColor: `${r.color}50`,
                          }}
                          className="font-bold border text-xs px-2 py-0.5"
                        >
                          {r.folder_name}
                        </Badge>
                        {r.priority != null && r.priority > 0 && (
                          <span className="text-[10px] text-amber-700 dark:text-amber-300 font-mono font-bold bg-amber-100/70 dark:bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-300/40">
                            Ưu tiên: P{r.priority}
                          </span>
                        )}
                        {r.rule_operator && (
                          <span className="text-[10px] font-mono font-bold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40 px-1.5 py-0.5 rounded border border-sky-300/40">
                            {r.rule_operator}
                          </span>
                        )}
                        {r.rule_enabled && (
                          <span className="text-[10px] text-amber-600 font-medium flex items-center gap-0.5 bg-amber-50 dark:bg-amber-950/30 px-1.5 py-0.5 rounded">
                            <Zap className="h-2.5 w-2.5" /> Rule
                          </span>
                        )}
                        {r.ai_enabled && (
                          <span className="text-[10px] text-purple-600 font-medium flex items-center gap-0.5 bg-purple-50 dark:bg-purple-950/30 px-1.5 py-0.5 rounded">
                            <Brain className="h-2.5 w-2.5" /> AI
                          </span>
                        )}
                        {r.auto_apply_gmail_label && (
                          <span className="text-[10px] text-sky-600 font-medium flex items-center gap-0.5 bg-sky-50 dark:bg-sky-950/30 px-1.5 py-0.5 rounded">
                            <Cloud className="h-2.5 w-2.5" /> Gmail
                          </span>
                        )}
                        {!r.auto_classify && (
                          <span className="text-[10px] text-slate-400 font-medium bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                            (Chỉ đề xuất)
                          </span>
                        )}
                      </div>

                      {r.description && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                          {r.description}
                        </div>
                      )}

                      <div className="text-[11px] text-slate-500 space-y-0.5">
                        {r.keywords && r.keywords.length > 0 && (
                          <div className="truncate">
                            <span className="font-semibold text-slate-600 dark:text-slate-400">Từ khóa:</span>{" "}
                            {r.keywords.join(", ")}
                          </div>
                        )}
                        {r.senders && r.senders.length > 0 && (
                          <div className="truncate font-mono text-[10px]">
                            <span className="font-semibold text-slate-600 dark:text-slate-400 font-sans">Người gửi:</span>{" "}
                            {r.senders.join(", ")}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleEditRule(r)}
                        className="h-7 w-7 text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/30 rounded-lg"
                        title="Chỉnh sửa luật này"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDeleteRule(r.id, r.folder_name)}
                        className="h-7 w-7 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg"
                        title="Xóa luật này"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* TAB 2: TẠO MỚI / CHỈNH SỬA LUẬT */}
          <TabsContent value="create" className="flex-1 overflow-y-auto space-y-3 mt-3 pr-1">
            <form
              onSubmit={handleSubmitRule}
              className="bg-slate-50/80 dark:bg-slate-950/60 p-4 rounded-xl border border-white/60 dark:border-white/10 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between pb-1 border-b border-slate-200/60 dark:border-slate-800/60">
                <h4 className="text-xs font-semibold text-sky-600 dark:text-sky-400 flex items-center gap-1.5 uppercase tracking-wider">
                  {editingRuleId ? <Edit3 className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  <span>{editingRuleId ? `Chỉnh Sửa Luật: ${folderName}` : "Thêm Thư Mục / Luật Mới"}</span>
                </h4>
                {editingRuleId && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={resetForm}
                    className="h-6 text-[11px] text-slate-500 hover:text-slate-800"
                  >
                    Hủy chỉnh sửa
                  </Button>
                )}
              </div>

              {/* Row 1: Name + Priority */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      Tên thư mục / Nhãn:
                    </label>
                    {gmailLabels.length > 0 && (
                      <span className="text-[10px] text-sky-600 dark:text-sky-400 font-medium">
                        ({gmailLabels.length} nhãn từ Gmail)
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="VD: Tuyển dụng, Học vụ, Nộp bài..."
                      value={folderName}
                      onChange={(e) => setFolderName(e.target.value)}
                      className="h-8 text-xs rounded-xl flex-1"
                      list="gmail-labels-datalist"
                    />
                    {gmailLabels.length > 0 && (
                      <select
                        className="h-8 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 px-2 text-slate-700 dark:text-slate-300 max-w-[150px] font-medium"
                        onChange={(e) => {
                          if (e.target.value) setFolderName(e.target.value);
                        }}
                        value=""
                      >
                        <option value="">▼ Nhãn Gmail</option>
                        {gmailLabels.map((lbl) => (
                          <option key={lbl} value={lbl}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <datalist id="gmail-labels-datalist">
                    {gmailLabels.map((lbl) => (
                      <option key={lbl} value={lbl} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Độ ưu tiên (Priority):
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={9999}
                    placeholder="0"
                    value={priority}
                    onChange={(e) => setPriority(parseInt(e.target.value) || 0)}
                    className="h-8 text-xs rounded-xl"
                  />
                </div>
              </div>

              {/* Description – quan trọng cho AI */}
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  <span className="text-purple-600 dark:text-purple-400 font-semibold">★ Mô tả thư mục</span>{" "}
                  (AI Agent đọc mô tả này để hiểu ngữ nghĩa thực sự):
                </label>
                <Input
                  placeholder="VD: Chứa email liên quan đến ứng tuyển, phỏng vấn, thư mời nhận việc..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="h-8 text-xs rounded-xl"
                />
              </div>

              {/* Keywords + Senders */}
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Từ khóa quy tắc (cách nhau bởi dấu phẩy):
                </label>
                <Input
                  placeholder="VD: Interview, Recruitment, Tuyển dụng, Job offer"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  className="h-8 text-xs rounded-xl"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Người gửi / Tên miền (hỗ trợ wildcard *@domain):
                </label>
                <Input
                  placeholder="VD: *@student.edu.vn, daotao@truong.edu.vn, hr@company.com"
                  value={senders}
                  onChange={(e) => setSenders(e.target.value)}
                  className="h-8 text-xs rounded-xl font-mono"
                />
              </div>

              {/* Rule Operator */}
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">Toán tử kết hợp:</span>
                {RULE_OPERATORS.map((op) => (
                  <label key={op} className="flex items-center gap-1.5 cursor-pointer text-xs">
                    <input
                      type="radio"
                      name="ruleOperator"
                      value={op}
                      checked={ruleOperator === op}
                      onChange={() => setRuleOperator(op)}
                      className="accent-sky-500"
                    />
                    <span className="font-mono font-bold text-sky-700 dark:text-sky-300">{op}</span>
                    <span className="text-slate-500">
                      {op === "OR" ? "(khớp 1 trong các điều kiện)" : "(phải khớp tất cả)"}
                    </span>
                  </label>
                ))}
              </div>

              {/* Agent toggles */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 dark:text-slate-300">
                  <Checkbox checked={ruleEnabled} onCheckedChange={(c) => setRuleEnabled(!!c)} />
                  <Zap className="h-3.5 w-3.5 text-amber-500" />
                  <span>Rule Agent</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 dark:text-slate-300">
                  <Checkbox checked={aiEnabled} onCheckedChange={(c) => setAiEnabled(!!c)} />
                  <Brain className="h-3.5 w-3.5 text-purple-500" />
                  <span>AI Agent</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 dark:text-slate-300">
                  <Checkbox checked={autoClassify} onCheckedChange={(c) => setAutoClassify(!!c)} />
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Tự động chuyển</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 dark:text-slate-300">
                  <Checkbox checked={autoGmail} onCheckedChange={(c) => setAutoGmail(!!c)} />
                  <Cloud className="h-3.5 w-3.5 text-sky-400" />
                  <span>Sync Gmail</span>
                </label>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTab("list")}
                  className="rounded-xl text-xs h-8 gap-1"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>Về Danh Sách</span>
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmitting}
                  className="bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs h-8 gap-1.5 shadow-sm"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{isSubmitting ? "Đang lưu..." : editingRuleId ? "Lưu Thay Đổi" : "Lưu Luật Mới"}</span>
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
