import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileSearch,
  MapPinCheck,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { authedFetch, FONT, GOLD, GREEN, TEXT } from "@/lib/dashboard-shared";

interface EvaluationTask {
  _id: string;
  TaskType: string;
  ExecutionMode: "Automated" | "Human";
  Title: string;
  Instructions: string;
  Status: "Pending" | "Assigned" | "InProgress" | "Completed" | "Failed" | "Cancelled";
  PrivacyScope: string;
  DueAt?: string | null;
  StartedAt?: string | null;
  CompletedAt?: string | null;
  ResultSummary?: string;
  FailureReason?: string;
  AccreditationRequestID: string;
  OrganizationID?: {
    _id?: string;
    OrganizationName?: string;
    TradeName?: string;
    OrganizationType?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

const TASK_META: Record<string, { label: string; icon: typeof Bot; bg: string; text: string }> = {
  AiOnline: { label: "التقييم الآلي عبر الإنترنت", icon: Bot, bg: "#EDE9FE", text: "#6D28D9" },
  AutomatedDocuments: { label: "التحقق الآلي من الوثائق", icon: FileSearch, bg: "#EFF6FF", text: "#1D4ED8" },
  DeskEvaluation: { label: "التقييم المكتبي", icon: ClipboardCheck, bg: "#E8F4F0", text: GREEN },
  FieldEvaluation: { label: "التقييم الميداني", icon: MapPinCheck, bg: "#FFF7E6", text: "#9A6700" },
};

const STATUS_META: Record<string, { label: string; bg: string; text: string }> = {
  Pending: { label: "بانتظار التنفيذ", bg: "#F3F4F6", text: "#4B5563" },
  Assigned: { label: "جديدة", bg: "#DBEAFE", text: "#1E40AF" },
  InProgress: { label: "قيد التنفيذ", bg: "#FEF3C7", text: "#92400E" },
  Completed: { label: "مكتملة", bg: "#D1FAE5", text: "#065F46" },
  Failed: { label: "متعثرة", bg: "#FEE2E2", text: "#7F1D1D" },
  Cancelled: { label: "ملغاة", bg: "#F3F4F6", text: "#374151" },
};

const FILTERS = [
  { key: "all", label: "الكل" },
  { key: "Assigned", label: "جديدة" },
  { key: "InProgress", label: "قيد التنفيذ" },
  { key: "Completed", label: "مكتملة" },
  { key: "Failed", label: "متعثرة" },
] as const;

function fmtDate(value?: string | null): string {
  if (!value) return "دون موعد محدد";
  return new Date(value).toLocaleString("ar-YE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isOverdue(task: EvaluationTask): boolean {
  if (!task.DueAt || ["Completed", "Cancelled"].includes(task.Status)) return false;
  return new Date(task.DueAt).getTime() < Date.now();
}

export function EvaluationTasksTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resultSummary, setResultSummary] = useState("");
  const [failureReason, setFailureReason] = useState("");

  const tasksQuery = useQuery<{ tasks: EvaluationTask[] }>({
    queryKey: ["my-evaluation-tasks"],
    queryFn: () => authedFetch("/api/evaluation-tasks/my"),
    retry: false,
  });

  const tasks = tasksQuery.data?.tasks ?? [];
  const filteredTasks = useMemo(
    () => (filter === "all" ? tasks : tasks.filter((task) => task.Status === filter)),
    [filter, tasks],
  );
  const selected = tasks.find((task) => task._id === selectedId) ?? filteredTasks[0] ?? null;

  const updateMutation = useMutation({
    mutationFn: ({ id, status, resultSummary, failureReason }: {
      id: string;
      status: "InProgress" | "Completed" | "Failed";
      resultSummary?: string;
      failureReason?: string;
    }) => authedFetch(`/api/evaluation-tasks/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, resultSummary, failureReason }),
    }),
    onSuccess: (data: any) => {
      toast({ title: "✅ تم تحديث المهمة", description: data?.message ?? "تم حفظ الإجراء في سجل التدقيق." });
      setResultSummary("");
      setFailureReason("");
      void queryClient.invalidateQueries({ queryKey: ["my-evaluation-tasks"] });
    },
    onError: (error: any) => {
      toast({ title: "تعذّر تحديث المهمة", description: error?.message ?? "راجع البيانات وحالة المهمة.", variant: "destructive" });
    },
  });

  const counts = useMemo(() => ({
    total: tasks.length,
    active: tasks.filter((task) => ["Assigned", "InProgress", "Failed"].includes(task.Status)).length,
    completed: tasks.filter((task) => task.Status === "Completed").length,
    overdue: tasks.filter(isOverdue).length,
  }), [tasks]);

  return (
    <div className="space-y-5" style={{ fontFamily: FONT }}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-base font-extrabold" style={{ color: TEXT }}>مهامي التقييمية</h2>
          <p className="text-xs mt-1" style={{ color: "#777" }}>المهام المحالة إلى حسابك فقط، مع تسجيل كل انتقال في سجل التدقيق.</p>
        </div>
        <button
          onClick={() => void tasksQuery.refetch()}
          disabled={tasksQuery.isFetching}
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold border"
          style={{ background: "#fff", color: GREEN, borderColor: "#A3CCBF", cursor: "pointer" }}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${tasksQuery.isFetching ? "animate-spin" : ""}`} />
          تحديث المهام
        </button>
      </div>

      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
        {[
          { label: "إجمالي المهام", value: counts.total, icon: ClipboardCheck, color: GREEN, bg: "#E8F4F0" },
          { label: "المهام النشطة", value: counts.active, icon: PlayCircle, color: GOLD, bg: "#FFF7E6" },
          { label: "المهام المكتملة", value: counts.completed, icon: CheckCircle2, color: "#047857", bg: "#D1FAE5" },
          { label: "متأخرة", value: counts.overdue, icon: AlertTriangle, color: "#B91C1C", bg: "#FEE2E2" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl p-3 flex items-center gap-3" style={{ background: "#fff", border: "1px solid #E0EAE7" }}>
              <div className="h-9 w-9 rounded-lg flex items-center justify-center" style={{ background: card.bg }}>
                <Icon className="h-4 w-4" style={{ color: card.color }} />
              </div>
              <div><p className="text-xl font-black" style={{ color: card.color }}>{card.value}</p><p className="text-[11px]" style={{ color: "#777" }}>{card.label}</p></div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            onClick={() => setFilter(item.key)}
            className="rounded-lg px-3 py-1.5 text-xs font-bold border"
            style={{
              background: filter === item.key ? GREEN : "#fff",
              color: filter === item.key ? "#fff" : "#555",
              borderColor: filter === item.key ? GREEN : "#E0EAE7",
              cursor: "pointer",
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tasksQuery.isLoading ? (
        <div className="rounded-xl p-10 text-center" style={{ background: "#fff", border: "1px solid #E0EAE7", color: "#888" }}>جارٍ تحميل المهام…</div>
      ) : tasksQuery.isError ? (
        <div className="rounded-xl p-4 flex items-start gap-2" style={{ background: "#FEE2E2", color: "#7F1D1D" }}>
          <AlertTriangle className="h-4 w-4 mt-0.5" />
          <p className="text-xs font-bold">تعذّر تحميل نافذة المهام. تحقق من صلاحية الحساب أو أعد تسجيل الدخول.</p>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="rounded-xl p-10 text-center" style={{ background: "#fff", border: "1px solid #E0EAE7" }}>
          <ClipboardCheck className="h-10 w-10 mx-auto mb-2" style={{ color: "#BBB" }} />
          <p className="text-sm font-bold" style={{ color: "#777" }}>لا توجد مهام ضمن هذا التصنيف.</p>
        </div>
      ) : (
        <div className="grid gap-4" style={{ gridTemplateColumns: "minmax(280px, 360px) minmax(0, 1fr)" }}>
          <div className="space-y-2" style={{ maxHeight: "calc(100vh - 300px)", overflowY: "auto" }}>
            {filteredTasks.map((task) => {
              const meta = TASK_META[task.TaskType] ?? { label: task.Title, icon: ClipboardCheck, bg: "#F3F4F6", text: "#4B5563" };
              const status = STATUS_META[task.Status] ?? { label: task.Status, bg: "#F3F4F6", text: "#4B5563" };
              const Icon = meta.icon;
              const overdue = isOverdue(task);
              return (
                <button
                  key={task._id}
                  onClick={() => setSelectedId(task._id)}
                  className="w-full rounded-xl p-3 text-right"
                  style={{ background: selected?._id === task._id ? "#E8F4F0" : "#fff", border: `1.5px solid ${selected?._id === task._id ? GREEN : "#E0EAE7"}`, cursor: "pointer" }}
                >
                  <div className="flex items-start gap-3">
                    <div className="h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: meta.bg }}>
                      <Icon className="h-4 w-4" style={{ color: meta.text }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-extrabold truncate" style={{ color: TEXT }}>{meta.label}</p>
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-black whitespace-nowrap" style={{ background: status.bg, color: status.text }}>{status.label}</span>
                      </div>
                      <p className="text-xs mt-1 truncate" style={{ color: "#666" }}>{task.OrganizationID?.OrganizationName ?? "جهة غير متاحة"}</p>
                      <p className="text-[11px] mt-1" style={{ color: overdue ? "#B91C1C" : "#888" }}>{overdue ? "⚠️ متأخرة — " : ""}{fmtDate(task.DueAt)}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {selected && (
            <div className="rounded-2xl p-5 space-y-5" style={{ background: "#fff", border: "1px solid #E0EAE7" }}>
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <p className="text-xs font-bold" style={{ color: "#888" }}>{TASK_META[selected.TaskType]?.label ?? selected.Title}</p>
                  <h3 className="text-lg font-black mt-1" style={{ color: TEXT }}>{selected.OrganizationID?.OrganizationName ?? "جهة غير متاحة"}</h3>
                  {selected.OrganizationID?.TradeName && <p className="text-xs mt-0.5" style={{ color: "#777" }}>{selected.OrganizationID.TradeName}</p>}
                </div>
                <span className="rounded-full px-3 py-1 text-xs font-black" style={{ background: STATUS_META[selected.Status]?.bg ?? "#F3F4F6", color: STATUS_META[selected.Status]?.text ?? "#4B5563" }}>
                  {STATUS_META[selected.Status]?.label ?? selected.Status}
                </span>
              </div>

              <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
                <div className="rounded-xl p-3" style={{ background: "#F8FBFA" }}><p className="text-[11px] font-bold" style={{ color: "#888" }}>الموعد النهائي</p><p className="text-sm font-bold mt-1" style={{ color: isOverdue(selected) ? "#B91C1C" : TEXT }}>{fmtDate(selected.DueAt)}</p></div>
                <div className="rounded-xl p-3" style={{ background: "#F8FBFA" }}><p className="text-[11px] font-bold" style={{ color: "#888" }}>نطاق الخصوصية</p><p className="text-sm font-bold mt-1" style={{ color: TEXT }}>{selected.PrivacyScope === "Restricted" ? "مقيّد — وفق الصلاحية" : selected.PrivacyScope}</p></div>
              </div>

              <div className="rounded-xl p-4" style={{ background: "#F9FAFB", border: "1px solid #E5E7EB" }}>
                <p className="text-xs font-extrabold mb-2" style={{ color: TEXT }}>تعليمات المهمة</p>
                <p className="text-sm leading-7" style={{ color: "#555" }}>{selected.Instructions}</p>
              </div>

              {selected.ResultSummary && (
                <div className="rounded-xl p-4" style={{ background: "#D1FAE5", color: "#065F46" }}>
                  <p className="text-xs font-extrabold mb-1">ملخص النتيجة</p><p className="text-sm leading-6">{selected.ResultSummary}</p>
                </div>
              )}
              {selected.FailureReason && (
                <div className="rounded-xl p-4" style={{ background: "#FEE2E2", color: "#7F1D1D" }}>
                  <p className="text-xs font-extrabold mb-1">سبب التعثر</p><p className="text-sm leading-6">{selected.FailureReason}</p>
                </div>
              )}

              {selected.Status === "Assigned" && (
                <button
                  onClick={() => updateMutation.mutate({ id: selected._id, status: "InProgress" })}
                  disabled={updateMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
                  style={{ background: GREEN, color: "#fff", border: "none", cursor: "pointer" }}
                >
                  <PlayCircle className="h-4 w-4" /> بدء تنفيذ المهمة
                </button>
              )}

              {selected.Status === "Failed" && (
                <button
                  onClick={() => updateMutation.mutate({ id: selected._id, status: "InProgress" })}
                  disabled={updateMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
                  style={{ background: GOLD, color: "#fff", border: "none", cursor: "pointer" }}
                >
                  <RotateCcw className="h-4 w-4" /> إعادة فتح المهمة
                </button>
              )}

              {selected.Status === "InProgress" && (
                <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                  <div className="rounded-xl p-4 space-y-3" style={{ background: "#F0FDF4", border: "1px solid #BBF7D0" }}>
                    <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" style={{ color: "#047857" }} /><p className="text-xs font-extrabold" style={{ color: "#065F46" }}>إكمال المهمة</p></div>
                    <textarea value={resultSummary} onChange={(event) => setResultSummary(event.target.value)} rows={4} placeholder="أدخل ملخصاً مهنياً للنتيجة (20 حرفاً على الأقل)..." className="w-full rounded-lg px-3 py-2 text-sm resize-none" style={{ border: "1px solid #A7F3D0", fontFamily: FONT }} />
                    <button onClick={() => updateMutation.mutate({ id: selected._id, status: "Completed", resultSummary })} disabled={resultSummary.trim().length < 20 || updateMutation.isPending} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold" style={{ background: resultSummary.trim().length >= 20 ? "#047857" : "#9CA3AF", color: "#fff", border: "none" }}><CheckCircle2 className="h-3.5 w-3.5" /> اعتماد الإكمال</button>
                  </div>

                  <div className="rounded-xl p-4 space-y-3" style={{ background: "#FFF7F7", border: "1px solid #FECACA" }}>
                    <div className="flex items-center gap-2"><XCircle className="h-4 w-4" style={{ color: "#B91C1C" }} /><p className="text-xs font-extrabold" style={{ color: "#7F1D1D" }}>تسجيل تعثر المهمة</p></div>
                    <textarea value={failureReason} onChange={(event) => setFailureReason(event.target.value)} rows={4} placeholder="وضح سبب التعثر (10 أحرف على الأقل)..." className="w-full rounded-lg px-3 py-2 text-sm resize-none" style={{ border: "1px solid #FECACA", fontFamily: FONT }} />
                    <button onClick={() => updateMutation.mutate({ id: selected._id, status: "Failed", failureReason })} disabled={failureReason.trim().length < 10 || updateMutation.isPending} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold" style={{ background: failureReason.trim().length >= 10 ? "#B91C1C" : "#9CA3AF", color: "#fff", border: "none" }}><XCircle className="h-3.5 w-3.5" /> تسجيل التعثر</button>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 text-[11px]" style={{ color: "#888" }}>
                <Clock3 className="h-3.5 w-3.5" />
                آخر تحديث: {fmtDate(selected.updatedAt)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
