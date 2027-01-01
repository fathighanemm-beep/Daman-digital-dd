/**
 * Complaints Management Interface — لوحة إدارة الشكاوى
 *
 * Phase 8A (Slice 1 + Slice 2) — read + status transitions only.
 * Uses ONLY existing backend endpoints via generated hooks:
 *   - useListComplaints()        GET  /api/complaints        (Admin/Evaluator see all)
 *   - useGetComplaint(id)        GET  /api/complaints/:id
 *   - useUpdateComplaintStatus() PATCH /api/complaints/:id/status  (Admin-only)
 *
 * Server-side filters (status / risk / priority) + client-side text search.
 * A sliding detail drawer mirrors the ClaimsManagementTab pattern.
 */
import React, { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListComplaints,
  useGetComplaint,
  useUpdateComplaintStatus,
  getListComplaintsQueryKey,
  getGetComplaintQueryKey,
  type Complaint as ApiComplaint,
  type ListComplaintsParams,
  type UpdateComplaintStatusInput,
} from "@workspace/api-client-react";
import {
  Search, Eye, X, AlertTriangle, Clock, CheckCircle2, XCircle,
  FileText, User, Building2, ShieldAlert, Hash, Calendar, Phone,
  Package, Coins, Flame, Info,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { GREEN, GOLD, BG, FONT } from "@/lib/dashboard-shared";

// ── Types ────────────────────────────────────────────────────────────────────
// The generated `Complaint` type under-describes the payload: the API returns
// guest/entity fields and (on the detail route) a populated OrganizationID that
// the OpenAPI schema omits. We augment a local view-model for display only.

type ComplaintStatusValue = UpdateComplaintStatusInput["Status"];

interface PopulatedOrg {
  _id: string;
  OrganizationName?: string;
  TradeName?: string;
  OrganizationType?: string;
  TrustScore?: number;
  RiskLevel?: string;
}

type AdminComplaint = Omit<ApiComplaint, "OrganizationID"> & {
  GuestName?: string | null;
  GuestPhone?: string | null;
  EntityName?: string;
  IsRegisteredEntity?: boolean;
  ScenarioName?: string;
  ScenarioNameAr?: string;
  OrganizationID?: string | PopulatedOrg | null;
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function getAdminAccountType(): string {
  try {
    const tok = localStorage.getItem("yd_admin_token") ?? "";
    const part = tok.split(".")[1];
    if (!part) return "";
    return JSON.parse(atob(part)).accountType ?? "";
  } catch {
    return "";
  }
}

function orgOf(c: AdminComplaint): PopulatedOrg | null {
  return c.OrganizationID && typeof c.OrganizationID === "object" ? (c.OrganizationID as PopulatedOrg) : null;
}

function complainantName(c: AdminComplaint): string {
  if (c.GuestName) return c.GuestName;
  if (c.ComplainantID) return "مستخدم مسجّل";
  return "—";
}

function entityName(c: AdminComplaint): string {
  if (c.EntityName) return c.EntityName;
  const org = orgOf(c);
  return org?.TradeName || org?.OrganizationName || "—";
}

function fmtDate(iso?: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("ar-YE", { year: "numeric", month: "short", day: "numeric" });
}
function fmtDateTime(iso?: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("ar-YE", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}
function fmtAmount(n?: number): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("ar-YE").format(n);
}

// ── Label + colour maps ──────────────────────────────────────────────────────

const STATUS_AR: Record<string, string> = {
  New: "جديدة",
  UnderReview: "قيد المراجعة",
  WaitingResponse: "بانتظار رد",
  UnderProcessing: "قيد المعالجة",
  Resolved: "محسومة",
  Rejected: "مرفوضة",
  Closed: "مغلقة",
};
const RISK_AR: Record<string, string> = {
  Low: "منخفضة", Medium: "متوسطة", High: "عالية", Critical: "حرجة",
};
const PRIORITY_AR: Record<string, string> = {
  Normal: "عادية", Urgent: "عاجلة", Immediate: "فورية",
};
const RISK_CATEGORY_AR: Record<string, string> = {
  Catastrophic: "كارثية", VeryHigh: "مرتفعة جدًا", High: "مرتفعة", Medium: "متوسطة", Low: "منخفضة",
};

type Palette = { bg: string; text: string; border: string };

const STATUS_CFG: Record<string, Palette> = {
  New:             { bg: "#EFF6FF", text: "#1E40AF", border: "#BFDBFE" },
  UnderReview:     { bg: "#EEF2FF", text: "#3730A3", border: "#C7D2FE" },
  WaitingResponse: { bg: "#FEF3C7", text: "#92400E", border: "#FCD34D" },
  UnderProcessing: { bg: "#F0F9FF", text: "#075985", border: "#BAE6FD" },
  Resolved:        { bg: "#D1FAE5", text: "#065F46", border: "#6EE7B7" },
  Rejected:        { bg: "#FEE2E2", text: "#991B1B", border: "#FCA5A5" },
  Closed:          { bg: "#F3F4F6", text: "#374151", border: "#D1D5DB" },
};
const RISK_CFG: Record<string, Palette> = {
  Low:      { bg: "#EDFAF3", text: "#1A7A4A", border: "#A7E6C5" },
  Medium:   { bg: "#FFF8E8", text: "#9A6B00", border: "#F0D080" },
  High:     { bg: "#FFF1E8", text: "#B4530E", border: "#F5C6A0" },
  Critical: { bg: "#FFF1F0", text: "#B53E3E", border: "#F5BCBC" },
};
const PRIORITY_CFG: Record<string, Palette> = {
  Normal:    { bg: "#F3F4F6", text: "#374151", border: "#D1D5DB" },
  Urgent:    { bg: "#FEF3C7", text: "#92400E", border: "#FCD34D" },
  Immediate: { bg: "#FEE2E2", text: "#991B1B", border: "#FCA5A5" },
};

const CLOSED_STATUSES: ComplaintStatusValue[] = ["Resolved", "Rejected", "Closed"];

function Pill({ label, cfg }: { label: string; cfg: Palette }) {
  return (
    <span
      className="inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-bold border whitespace-nowrap"
      style={{ background: cfg.bg, color: cfg.text, borderColor: cfg.border, fontFamily: FONT }}
    >
      {label}
    </span>
  );
}

function StatusPill({ status }: { status: string }) {
  return <Pill label={STATUS_AR[status] ?? status} cfg={STATUS_CFG[status] ?? PRIORITY_CFG.Normal} />;
}
function RiskPill({ level }: { level: string }) {
  return <Pill label={RISK_AR[level] ?? level} cfg={RISK_CFG[level] ?? PRIORITY_CFG.Normal} />;
}
function PriorityPill({ priority }: { priority: string }) {
  return <Pill label={PRIORITY_AR[priority] ?? priority} cfg={PRIORITY_CFG[priority] ?? PRIORITY_CFG.Normal} />;
}

// ── Detail drawer ────────────────────────────────────────────────────────────

const STATUS_ACTIONS: { status: ComplaintStatusValue; label: string }[] = [
  { status: "UnderReview",     label: "قيد المراجعة" },
  { status: "WaitingResponse", label: "بانتظار رد" },
  { status: "UnderProcessing", label: "قيد المعالجة" },
  { status: "Resolved",        label: "حسم الشكوى" },
  { status: "Rejected",        label: "رفض الشكوى" },
  { status: "Closed",          label: "إغلاق الشكوى" },
];

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 py-2" style={{ borderBottom: "1px solid #F0F4F2" }}>
      <div className="h-7 w-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: "#E8F4F0" }}>
        <span style={{ color: GREEN }}>{icon}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold mb-0.5" style={{ color: "#999" }}>{label}</p>
        <div className="text-xs font-semibold break-words" style={{ color: "#333" }}>{value}</div>
      </div>
    </div>
  );
}

function ComplaintDrawer({
  complaintId,
  isAdmin,
  onClose,
}: {
  complaintId: string;
  isAdmin: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [confirmStatus, setConfirmStatus] = useState<ComplaintStatusValue | null>(null);

  const { data, isLoading, refetch } = useGetComplaint(complaintId, {
    query: { queryKey: getGetComplaintQueryKey(complaintId), staleTime: 0 },
  });
  const updateStatus = useUpdateComplaintStatus();

  const c = data?.complaint as AdminComplaint | undefined;
  const isOverdue = data?.isOverdue ?? false;
  const org = c ? orgOf(c) : null;

  function invalidateComplaints() {
    queryClient.invalidateQueries({
      predicate: (q) =>
        Array.isArray(q.queryKey) &&
        typeof q.queryKey[0] === "string" &&
        (q.queryKey[0] as string).startsWith("/api/complaints"),
    });
  }

  function runUpdate(status: ComplaintStatusValue) {
    updateStatus.mutate(
      { id: complaintId, data: { Status: status } },
      {
        onSuccess: () => {
          toast({ title: "تم تحديث الحالة", description: `الحالة الآن: ${STATUS_AR[status] ?? status}` });
          setConfirmStatus(null);
          refetch();
          invalidateComplaints();
        },
        onError: (err: unknown) => {
          const e = err as { message?: string; error?: string };
          toast({
            title: "تعذّر تحديث الحالة",
            description: e?.error ?? e?.message ?? "حدث خطأ غير متوقع",
            variant: "destructive",
          });
        },
      },
    );
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40" style={{ background: "rgba(0,0,0,0.45)" }} onClick={onClose} data-testid="complaint-drawer-backdrop" />

      {/* Panel */}
      <div
        className="fixed top-0 right-0 h-full z-50 flex flex-col"
        style={{ width: "min(560px, 98vw)", background: "#fff", boxShadow: "-4px 0 40px rgba(0,0,0,0.15)", fontFamily: FONT }}
        data-testid="complaint-drawer"
      >
        {/* Header */}
        <div className="flex-shrink-0 px-5 py-4 flex items-center gap-3" style={{ background: GREEN }}>
          <button onClick={onClose} className="text-white/70 hover:text-white transition-colors ml-auto order-last" data-testid="button-close-complaint-drawer">
            <X className="h-5 w-5" />
          </button>
          <div className="flex-1 min-w-0">
            {isLoading || !c ? (
              <Skeleton className="h-5 w-40 rounded-lg bg-white/20" />
            ) : (
              <>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-white text-sm" data-testid="text-drawer-complaint-ref">#{c._id.slice(-6)}</span>
                  <StatusPill status={c.Status} />
                  {c.IsUrgent && (
                    <span className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold border" style={{ background: "#FEE2E2", color: "#991B1B", borderColor: "#FCA5A5" }}>
                      <Flame className="h-3 w-3" /> عاجلة
                    </span>
                  )}
                </div>
                <div className="text-white/70 text-xs mt-0.5">{c.ComplaintType}</div>
              </>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {isLoading || !c ? (
            <div className="p-5 space-y-3">
              {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-xl" />)}
            </div>
          ) : (
            <div className="p-5">
              {/* Badges row */}
              <div className="flex flex-wrap gap-2 mb-4">
                <RiskPill level={c.RiskLevel} />
                <PriorityPill priority={c.Priority} />
                {c.SLABreached && (
                  <span className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold border" style={{ background: "#FEE2E2", color: "#991B1B", borderColor: "#FCA5A5" }}>
                    <AlertTriangle className="h-3 w-3" /> تجاوز المهلة
                  </span>
                )}
                {isOverdue && !c.SLABreached && (
                  <span className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold border" style={{ background: "#FFF7ED", color: "#9A3412", borderColor: "#FDBA74" }}>
                    <Clock className="h-3 w-3" /> متأخرة
                  </span>
                )}
              </div>

              {/* Parties */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="rounded-xl p-3" style={{ background: BG, border: "1px solid #E8EDEB" }}>
                  <div className="flex items-center gap-1.5 mb-1">
                    <User className="h-3.5 w-3.5" style={{ color: GREEN }} />
                    <span className="text-[10px] font-bold" style={{ color: "#888" }}>مقدّم الشكوى</span>
                  </div>
                  <p className="text-xs font-bold" style={{ color: "#333" }} data-testid="text-drawer-complainant">{complainantName(c)}</p>
                  {c.GuestPhone && (
                    <p className="text-[11px] font-mono mt-0.5 flex items-center gap-1" style={{ color: "#888" }}>
                      <Phone className="h-3 w-3" /> {c.GuestPhone}
                    </p>
                  )}
                </div>
                <div className="rounded-xl p-3" style={{ background: BG, border: "1px solid #E8EDEB" }}>
                  <div className="flex items-center gap-1.5 mb-1">
                    <Building2 className="h-3.5 w-3.5" style={{ color: GOLD }} />
                    <span className="text-[10px] font-bold" style={{ color: "#888" }}>الجهة المشتكى عليها</span>
                  </div>
                  <p className="text-xs font-bold" style={{ color: "#333" }} data-testid="text-drawer-entity">{entityName(c)}</p>
                  <p className="text-[11px] mt-0.5" style={{ color: "#888" }}>
                    {c.IsRegisteredEntity ? "جهة مسجّلة" : "جهة غير مسجّلة"}
                    {org?.TrustScore != null && ` · الثقة: ${org.TrustScore}/100`}
                  </p>
                </div>
              </div>

              {/* Details */}
              <div className="rounded-xl px-3 mb-4" style={{ background: "#fff", border: "1px solid #E8EDEB" }}>
                <DetailRow icon={<Hash className="h-3.5 w-3.5" />} label="الرقم المرجعي" value={<span className="font-mono">{c._id}</span>} />
                <DetailRow icon={<FileText className="h-3.5 w-3.5" />} label="نوع الشكوى" value={c.ComplaintType} />
                <DetailRow icon={<Package className="h-3.5 w-3.5" />} label="رقم الطلب" value={c.OrderNumber || "—"} />
                <DetailRow icon={<Coins className="h-3.5 w-3.5" />} label="المبلغ" value={`${fmtAmount(c.Amount)} ﷼`} />
                <DetailRow icon={<FileText className="h-3.5 w-3.5" />} label="تفاصيل الشكوى" value={<span className="leading-relaxed font-normal">{c.ComplaintDescription}</span>} />
              </div>

              {/* Risk assessment */}
              <div className="rounded-xl px-3 mb-4" style={{ background: "#fff", border: "1px solid #E8EDEB" }}>
                <DetailRow icon={<ShieldAlert className="h-3.5 w-3.5" />} label="درجة الخطورة" value={`${c.RiskScore}/100 · ${RISK_AR[c.RiskLevel] ?? c.RiskLevel}`} />
                {c.RiskCategory && (
                  <DetailRow icon={<AlertTriangle className="h-3.5 w-3.5" />} label="تصنيف الخطورة" value={RISK_CATEGORY_AR[c.RiskCategory] ?? c.RiskCategory} />
                )}
                {(c.ScenarioNameAr || c.ScenarioName) && (
                  <DetailRow icon={<Info className="h-3.5 w-3.5" />} label="السيناريو" value={c.ScenarioNameAr || c.ScenarioName} />
                )}
              </div>

              {/* Dates */}
              <div className="rounded-xl px-3 mb-2" style={{ background: "#fff", border: "1px solid #E8EDEB" }}>
                <DetailRow icon={<Calendar className="h-3.5 w-3.5" />} label="تاريخ الإنشاء" value={fmtDateTime(c.createdAt)} />
                <DetailRow
                  icon={<Clock className="h-3.5 w-3.5" />}
                  label="الموعد النهائي للحل"
                  value={<span style={{ color: isOverdue ? "#DC2626" : "#333" }}>{fmtDateTime(c.ResolutionDeadline)}</span>}
                />
                {c.ClosedAt && (
                  <DetailRow icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="تاريخ الإغلاق" value={fmtDateTime(c.ClosedAt)} />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer — status actions */}
        {!isLoading && c && (
          <div className="flex-shrink-0 px-5 py-4" style={{ borderTop: "1px solid #E0EAE7", background: BG }}>
            {isAdmin ? (
              <>
                <p className="text-[11px] font-bold mb-2" style={{ color: "#888" }}>تغيير الحالة</p>
                <div className="flex flex-wrap gap-2">
                  {STATUS_ACTIONS.map((a) => {
                    const cfg = STATUS_CFG[a.status];
                    const isCurrent = c.Status === a.status;
                    return (
                      <button
                        key={a.status}
                        disabled={isCurrent || updateStatus.isPending}
                        onClick={() => setConfirmStatus(a.status)}
                        data-testid={`button-status-${a.status}`}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                        style={{ background: cfg.bg, color: cfg.text, borderColor: cfg.border, fontFamily: FONT }}
                      >
                        {a.label}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-xs text-center" style={{ color: "#999" }}>عرض فقط — لا تملك صلاحية تغيير حالة الشكوى</p>
            )}
          </div>
        )}
      </div>

      {/* Confirm dialog */}
      {confirmStatus && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.5)" }}>
          <div className="rounded-2xl bg-white p-6 w-full" style={{ maxWidth: 420, fontFamily: FONT }} data-testid="complaint-confirm-dialog">
            <h3 className="text-base font-extrabold mb-2" style={{ color: GREEN }}>تأكيد تغيير الحالة</h3>
            <p className="text-sm mb-1" style={{ color: "#444" }}>
              سيتم تغيير حالة الشكوى إلى «<span className="font-bold">{STATUS_AR[confirmStatus] ?? confirmStatus}</span>».
            </p>
            {confirmStatus === "Resolved" && (
              <p className="text-xs mb-2 flex items-center gap-1" style={{ color: "#9A6B00" }}>
                <AlertTriangle className="h-3.5 w-3.5" /> سيُحتسب أثر درجة الثقة للجهة المشتكى عليها.
              </p>
            )}
            {CLOSED_STATUSES.includes(confirmStatus) && confirmStatus !== "Resolved" && (
              <p className="text-xs mb-2" style={{ color: "#888" }}>سيتم إغلاق الشكوى وتسجيل تاريخ الإغلاق.</p>
            )}
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => runUpdate(confirmStatus)}
                disabled={updateStatus.isPending}
                data-testid="button-confirm-status"
                className="flex-1 rounded-lg py-2 text-sm font-bold text-white transition-opacity disabled:opacity-50"
                style={{ background: GREEN }}
              >
                {updateStatus.isPending ? "جاري التنفيذ..." : "تأكيد"}
              </button>
              <button
                onClick={() => setConfirmStatus(null)}
                disabled={updateStatus.isPending}
                data-testid="button-cancel-status"
                className="flex-1 rounded-lg py-2 text-sm font-bold border"
                style={{ borderColor: "#D1D5DB", color: "#555" }}
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ── Filter select ────────────────────────────────────────────────────────────

function FilterSelect({
  value, onChange, options, placeholder, testId,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
  testId: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      data-testid={testId}
      className="rounded-xl border px-3 py-2 text-sm font-semibold bg-white outline-none"
      style={{ borderColor: "#E0EAE7", color: "#333", fontFamily: FONT }}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

// ── Main tab ─────────────────────────────────────────────────────────────────

const GRID_COLS = "110px 150px 190px 150px 130px 100px 110px 120px 72px";

export default function ComplaintsTab() {
  const isAdmin = getAdminAccountType() === "Admin";

  const [statusFilter, setStatusFilter] = useState("");
  const [riskFilter, setRiskFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const params = useMemo<ListComplaintsParams>(() => {
    const p: ListComplaintsParams = {};
    if (statusFilter) p.status = statusFilter as ListComplaintsParams["status"];
    if (riskFilter) p.riskLevel = riskFilter as ListComplaintsParams["riskLevel"];
    if (priorityFilter) p.priority = priorityFilter as ListComplaintsParams["priority"];
    return p;
  }, [statusFilter, riskFilter, priorityFilter]);

  const { data, isLoading, error } = useListComplaints(params, {
    query: { queryKey: getListComplaintsQueryKey(params), retry: false },
  });
  const complaints = (data?.complaints ?? []) as AdminComplaint[];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return complaints;
    return complaints.filter((c) => {
      return (
        c._id.toLowerCase().includes(q) ||
        entityName(c).toLowerCase().includes(q) ||
        complainantName(c).toLowerCase().includes(q) ||
        (c.ComplaintType ?? "").toLowerCase().includes(q) ||
        (c.OrderNumber ?? "").toLowerCase().includes(q)
      );
    });
  }, [complaints, search]);

  const errStatus = (error as { status?: number } | null)?.status;

  return (
    <div style={{ fontFamily: FONT }} data-testid="complaints-tab">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
        <div>
          <h2 className="text-xl font-extrabold" style={{ color: GREEN }}>إدارة الشكاوى</h2>
          <p className="text-sm mt-0.5" style={{ color: "#888" }}>مراجعة الشكاوى وتحديث حالتها</p>
        </div>
        <div className="rounded-xl px-4 py-2 text-sm font-bold" style={{ background: "#E8F4F0", color: GREEN }} data-testid="text-complaints-count">
          {isLoading ? "…" : `${filtered.length} شكوى`}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 absolute top-1/2 -translate-y-1/2 right-3" style={{ color: "#AAA" }} />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالرقم المرجعي / الجهة / المشتكي / رقم الطلب"
            className="pr-9"
            style={{ fontFamily: FONT }}
            data-testid="input-search-complaints"
          />
        </div>
        <FilterSelect
          value={statusFilter} onChange={setStatusFilter} placeholder="كل الحالات" testId="select-status-filter"
          options={Object.keys(STATUS_AR).map((k) => ({ value: k, label: STATUS_AR[k]! }))}
        />
        <FilterSelect
          value={riskFilter} onChange={setRiskFilter} placeholder="كل مستويات الخطورة" testId="select-risk-filter"
          options={Object.keys(RISK_AR).map((k) => ({ value: k, label: RISK_AR[k]! }))}
        />
        <FilterSelect
          value={priorityFilter} onChange={setPriorityFilter} placeholder="كل الأولويات" testId="select-priority-filter"
          options={Object.keys(PRIORITY_AR).map((k) => ({ value: k, label: PRIORITY_AR[k]! }))}
        />
      </div>

      {/* Table */}
      <div className="rounded-2xl overflow-hidden shadow-sm" style={{ border: "1px solid #E0EAE7", background: "#fff" }}>
        <div className="overflow-x-auto">
          <div style={{ minWidth: 1132 }}>
            {/* Header row */}
            <div
              className="grid items-center px-4 py-3 text-[11px] font-bold"
              style={{ gridTemplateColumns: GRID_COLS, background: BG, color: "#888", borderBottom: "1px solid #E0EAE7" }}
            >
              <span>الرقم المرجعي</span>
              <span>مقدّم الشكوى</span>
              <span>الجهة</span>
              <span>النوع</span>
              <span>الحالة</span>
              <span>الخطورة</span>
              <span>الأولوية</span>
              <span>التاريخ</span>
              <span></span>
            </div>

            {/* Body */}
            {isLoading ? (
              <div className="p-4 space-y-2">
                {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}
              </div>
            ) : error ? (
              <div className="p-10 text-center">
                <AlertTriangle className="h-9 w-9 mx-auto mb-3" style={{ color: "#F0A0A0" }} />
                <p className="text-sm font-bold" style={{ color: "#B53E3E" }}>
                  {errStatus === 403 ? "لا تملك صلاحية الوصول إلى الشكاوى" : "تعذّر تحميل الشكاوى"}
                </p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center">
                <FileText className="h-10 w-10 mx-auto mb-3" style={{ color: "#CCC" }} />
                <p className="text-sm font-bold" style={{ color: "#888" }}>لا توجد شكاوى مطابقة</p>
              </div>
            ) : (
              filtered.map((c) => (
                <div
                  key={c._id}
                  className="grid items-center px-4 py-3 text-xs hover:bg-[#FAFCFB] transition-colors"
                  style={{ gridTemplateColumns: GRID_COLS, borderBottom: "1px solid #F0F4F2" }}
                  data-testid={`row-complaint-${c._id}`}
                >
                  <span className="font-mono font-bold" style={{ color: GREEN }} title={c._id} data-testid={`text-complaint-ref-${c._id}`}>
                    #{c._id.slice(-6)}
                  </span>
                  <span className="truncate" style={{ color: "#333" }} title={complainantName(c)}>{complainantName(c)}</span>
                  <span className="truncate font-semibold" style={{ color: "#333" }} title={entityName(c)}>{entityName(c)}</span>
                  <span className="truncate" style={{ color: "#555" }} title={c.ComplaintType}>{c.ComplaintType}</span>
                  <span><StatusPill status={c.Status} /></span>
                  <span><RiskPill level={c.RiskLevel} /></span>
                  <span><PriorityPill priority={c.Priority} /></span>
                  <span style={{ color: "#666" }}>{fmtDate(c.createdAt)}</span>
                  <span>
                    <button
                      onClick={() => setSelectedId(c._id)}
                      data-testid={`button-view-complaint-${c._id}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold border transition-colors hover:bg-[#E8F4F0]"
                      style={{ color: GREEN, borderColor: "#A3CCBF" }}
                    >
                      <Eye className="h-3.5 w-3.5" /> عرض
                    </button>
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Drawer */}
      {selectedId && (
        <ComplaintDrawer complaintId={selectedId} isAdmin={isAdmin} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}
