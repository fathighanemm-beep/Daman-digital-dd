import { useState, useEffect } from "react";
import { Award, Filter, ClipboardCheck } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { GREEN, TEXT, FONT, ORG_TYPE_AR, authedFetch } from "@/lib/dashboard-shared";
import { usePermissions } from "@/lib/usePermissions";
import {
  statusMeta, STATUS_FILTERS,
  type AccreditationRequest, type AccreditationReport,
} from "@/lib/accreditation";
import { AccreditationDetail, type ActionPayload } from "@/components/accreditation/AccreditationDetail";
import { EvaluationWorkflowPanel } from "@/components/accreditation/EvaluationWorkflowPanel";

export type { AccreditationRequest } from "@/lib/accreditation";

function ReportStrip({ report }: { report?: AccreditationReport }) {
  const cards: { label: string; value: number; color: string; bg: string }[] = [
    { label: "إجمالي الطلبات",       value: report?.total ?? 0,              color: TEXT,      bg: "#F3F4F6" },
    { label: "قيد المراجعة",         value: report?.underReview ?? 0,        color: "#1E40AF", bg: "#DBEAFE" },
    { label: "بانتظار الاستكمال",     value: report?.awaitingCompletion ?? 0, color: "#92400E", bg: "#FEF3C7" },
    { label: "مقبول مبدئياً",         value: report?.accepted ?? 0,           color: "#3730A3", bg: "#E0E7FF" },
    { label: "معتمد",                value: report?.accredited ?? 0,         color: "#065F46", bg: "#D1FAE5" },
    { label: "مرفوض",                value: report?.rejected ?? 0,           color: "#7F1D1D", bg: "#FEE2E2" },
    { label: "معلّق",                 value: report?.suspended ?? 0,          color: "#9A3412", bg: "#FFEDD5" },
    { label: "مسحوب",                value: report?.withdrawn ?? 0,          color: "#374151", bg: "#F3F4F6" },
  ];
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))" }}>
      {cards.map((c) => (
        <div key={c.label} className="rounded-xl px-3 py-2.5 text-center" style={{ background: c.bg, fontFamily: FONT }}>
          <p className="text-xl font-black tabular-nums" style={{ color: c.color }}>{c.value}</p>
          <p className="text-[11px] font-bold mt-0.5" style={{ color: c.color, opacity: 0.85 }}>{c.label}</p>
        </div>
      ))}
    </div>
  );
}

function RequestRow({ request, selected, onClick }: { request: AccreditationRequest; selected: boolean; onClick: () => void }) {
  const org  = request.organization;
  const meta = statusMeta(request.Status);
  return (
    <button
      onClick={onClick}
      className="w-full text-right rounded-xl px-3 py-3 transition-all"
      style={{ background: selected ? "#E8F4F0" : "#fff", border: `1.5px solid ${selected ? GREEN : "#E0EAE7"}`, cursor: "pointer", fontFamily: FONT }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-sm truncate" style={{ color: TEXT }}>{org?.OrganizationName ?? "—"}</span>
        <span className="text-[10px] whitespace-nowrap" style={{ color: "#999" }}>
          {new Date(request.createdAt).toLocaleDateString("ar-YE", { month: "short", day: "numeric" })}
        </span>
      </div>
      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ background: "#E8F4F0", color: GREEN }}>
          {ORG_TYPE_AR[org?.OrganizationType ?? ""] ?? org?.OrganizationType ?? "—"}
        </span>
        <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold border" style={{ background: meta.bg, borderColor: meta.border, color: meta.text }}>
          {meta.icon} {meta.label}
        </span>
      </div>
    </button>
  );
}

export function AccreditationsTab() {
  const { toast }   = useToast();
  const queryClient = useQueryClient();
  const { can }     = usePermissions();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedId, setSelectedId]     = useState<string | null>(null);
  const canEdit = can("accreditation-requests", "edit");
  const canViewTasks = can("evaluations", "view");
  const statusParam = STATUS_FILTERS.find((f) => f.key === statusFilter)?.statuses?.[0] ?? null;

  const { data: reportData } = useQuery<{ report: AccreditationReport }>({
    queryKey: ["admin-accreditations-report"],
    queryFn:  () => authedFetch("/api/admin/accreditations-report"),
    retry: false,
  });
  const { data: listData, isLoading } = useQuery<{ requests: AccreditationRequest[] }>({
    queryKey: ["admin-accreditations", statusFilter],
    queryFn: () => authedFetch(statusParam ? `/api/admin/accreditations?status=${statusParam}` : "/api/admin/accreditations"),
    retry: false,
  });
  const { data: evaluatorsData } = useQuery<{ evaluators: { _id: string; FullName: string }[] }>({
    queryKey: ["admin-accreditation-evaluators"],
    queryFn:  () => authedFetch("/api/admin/accreditations/evaluators"),
    retry: false,
    enabled: canEdit,
  });
  const { data: detailData, isLoading: detailLoading } = useQuery<{ request: AccreditationRequest }>({
    queryKey: ["admin-accreditation", selectedId],
    queryFn:  () => authedFetch(`/api/admin/accreditations/${selectedId}`),
    retry: false,
    enabled: !!selectedId,
  });

  const requests = listData?.requests ?? [];
  useEffect(() => {
    if (selectedId && !requests.some((r) => r._id === selectedId)) setSelectedId(null);
  }, [requests, selectedId]);

  const doAction = useMutation({
    mutationFn: ({ id, key, payload }: { id: string; key: string; payload: ActionPayload }) =>
      authedFetch(`/api/admin/accreditations/${id}/${key}`, { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: (res: any) => {
      toast({ title: "✅ تم", description: res?.message ?? "تم تنفيذ الإجراء بنجاح." });
      void queryClient.invalidateQueries({ queryKey: ["admin-accreditations"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-accreditations-report"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-accreditation", selectedId] });
      void queryClient.invalidateQueries({ queryKey: ["admin-organizations"] });
    },
    onError: (err: any) => toast({ title: "حدث خطأ", description: err?.message ?? "تعذّر تنفيذ العملية.", variant: "destructive" }),
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-base font-extrabold" style={{ color: TEXT, fontFamily: FONT }}>إدارة طلبات الاعتماد والتصاريح</h2>
        {canViewTasks && (
          <a href="/evaluation-tasks" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold" style={{ background: "#E8F4F0", color: GREEN, border: "1px solid #A3CCBF", textDecoration: "none", fontFamily: FONT }}>
            <ClipboardCheck className="h-4 w-4" /> نافذة مهامي التقييمية
          </a>
        )}
      </div>

      <ReportStrip report={reportData?.report} />

      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="h-4 w-4" style={{ color: "#999" }} />
        {STATUS_FILTERS.map((f) => {
          const count = f.statuses ? (reportData?.report.byStatus[f.statuses[0]] ?? 0) : (reportData?.report.total ?? 0);
          return (
            <button key={f.key} onClick={() => setStatusFilter(f.key)} className="rounded-lg px-3 py-1.5 text-xs font-bold border transition-all" style={{ background: statusFilter === f.key ? GREEN : "#fff", color: statusFilter === f.key ? "#fff" : "#555", borderColor: statusFilter === f.key ? GREEN : "#E0EAE7", fontFamily: FONT, cursor: "pointer" }}>
              {f.label}{count > 0 ? ` (${count})` : ""}
            </button>
          );
        })}
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: "minmax(0, 340px) minmax(0, 1fr)" }}>
        <div className="space-y-2" style={{ maxHeight: "calc(100vh - 260px)", overflowY: "auto" }}>
          {isLoading ? (
            <><Skeleton className="h-16 w-full rounded-xl" /><Skeleton className="h-16 w-full rounded-xl" /><Skeleton className="h-16 w-full rounded-xl" /></>
          ) : requests.length === 0 ? (
            <div className="rounded-xl p-8 text-center flex flex-col items-center" style={{ background: "#fff", border: "1px solid #E0EAE7", fontFamily: FONT }}>
              <Award className="h-10 w-10 mb-2" style={{ color: "#CCC" }} /><p className="text-sm font-bold" style={{ color: "#888" }}>لا توجد طلبات</p>
            </div>
          ) : requests.map((r) => <RequestRow key={r._id} request={r} selected={selectedId === r._id} onClick={() => setSelectedId(r._id)} />)}
        </div>

        <div>
          {!selectedId ? (
            <div className="rounded-2xl p-12 text-center flex flex-col items-center" style={{ background: "#fff", border: "1px solid #E0EAE7", fontFamily: FONT }}>
              <Award className="h-12 w-12 mb-3" style={{ color: "#CCC" }} /><p className="text-sm font-bold" style={{ color: "#888" }}>اختر طلباً لعرض تفاصيله واتخاذ إجراء</p>
            </div>
          ) : detailLoading || !detailData ? (
            <div className="space-y-3"><Skeleton className="h-24 w-full rounded-2xl" /><Skeleton className="h-40 w-full rounded-2xl" /><Skeleton className="h-40 w-full rounded-2xl" /></div>
          ) : (
            <div className="space-y-4">
              <EvaluationWorkflowPanel
                requestId={detailData.request._id}
                requestStatus={detailData.request.Status}
                evaluators={evaluatorsData?.evaluators ?? []}
                canLaunch={canEdit}
              />
              <AccreditationDetail
                request={detailData.request}
                evaluators={evaluatorsData?.evaluators ?? []}
                can={can}
                actionPending={doAction.isPending}
                onAction={(key, payload) => doAction.mutate({ id: detailData.request._id, key, payload })}
                onClose={() => setSelectedId(null)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
