/**
 * Claims Management Interface — لوحة إدارة المطالبات
 *
 * Features:
 *  - Color-coded table: Red=Overdue, Amber=Pending, Green=Resolved
 *  - Sliding drawer with Timeline, Evidence Gallery, Communication Log
 *  - Admin-only decision buttons (Accept / Reject / Request Info)
 *  - Every admin action writes to AuditLog via backend
 */
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle, Clock, CheckCircle2, XCircle, MessageSquare,
  Search, Filter, Eye, ChevronLeft, ChevronRight, X,
  FileText, Image as ImageIcon, Send, RotateCcw, Shield,
  ThumbsUp, ThumbsDown, HelpCircle, History, Paperclip,
  ArrowRight, User, Building2, AlertOctagon,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

// ── Constants ──────────────────────────────────────────────────────────────────
const GREEN      = "#0D5C46";
const GOLD       = "#C89D3D";
const FONT       = "'Cairo', sans-serif";
const BG         = "#FDFCF8";

function getToken() { return localStorage.getItem("yd_admin_token") ?? ""; }
function authedFetch(url: string, opts: RequestInit = {}) {
  return fetch(url, {
    ...opts,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}`, ...(opts.headers ?? {}) },
  }).then(async (r) => {
    const data = await r.json();
    if (!r.ok) throw data;
    return data;
  });
}

/** Decode the JWT payload to extract the admin's role. */
function getAdminAccountType(): string {
  try {
    const tok  = getToken();
    const part = tok.split(".")[1];
    if (!part) return "";
    return JSON.parse(atob(part)).accountType ?? "";
  } catch { return ""; }
}

// ── Types ──────────────────────────────────────────────────────────────────────

type SlaStatus = "overdue" | "pending_action" | "resolved";
type DecisionAction = "accept" | "reject" | "request_info" | "under_review";

interface PopulatedUser { _id: string; FullName: string; PhoneNumber?: string; Email?: string | null; }
interface PopulatedOrg  { _id: string; OrganizationName: string; TradeName?: string; OrganizationType?: string; TrustScore?: number; }

interface ClaimItem {
  _id:                   string;
  ClaimId:               string;
  Status:                string;
  Type:                  string;
  EvidenceUrls:          string[];
  ResolutionDecision:    string | null;
  ResolutionNotes:       string | null;
  ResolutionDate:        string | null;
  FirstResponseAt:       string | null;
  TrustDeductionApplied: boolean;
  createdAt:             string;
  slaStatus:             SlaStatus;
  dueDate:               string;
  ComplainantId:         PopulatedUser | null;
  RespondentId:          PopulatedOrg  | null;
}

interface AuditEntry {
  _id:        string;
  ActionType: string;
  Description: string;
  AdminNotes?: string;
  createdAt:  string;
}

interface ClaimDetail {
  dispute:      ClaimItem;
  auditHistory: AuditEntry[];
}

interface ListResponse {
  items: ClaimItem[];
  total: number; page: number; limit: number; pages: number;
  kpi:   { total: number; overdue: number; active: number };
}

// ── Helpers ────────────────────────────────────────────────────────────────────

const STATUS_AR: Record<string, string> = {
  new:                    "جديد",
  under_review:           "قيد المراجعة",
  waiting_for_response:   "بانتظار رد",
  resolved:               "محسوم",
  closed:                 "مغلق",
};
const TYPE_AR: Record<string, string> = {
  damage:           "ضرر",
  delay:            "تأخير",
  misrepresentation:"تضليل",
};

const SLA_CFG = {
  overdue:        { rowBg: "#FFF5F5", leftBorder: "#EF4444", badgeBg: "#FEE2E2", badgeText: "#B91C1C", badgeBorder: "#FCA5A5", icon: <AlertOctagon className="h-3 w-3" />, label: "متأخر عن الموعد" },
  pending_action: { rowBg: "#FFFBF0", leftBorder: "#F59E0B", badgeBg: "#FEF3C7", badgeText: "#92400E", badgeBorder: "#FCD34D", icon: <Clock className="h-3 w-3" />,         label: "قيد الإجراء"  },
  resolved:       { rowBg: "#ffffff", leftBorder: "#10B981", badgeBg: "#D1FAE5", badgeText: "#065F46", badgeBorder: "#6EE7B7", icon: <CheckCircle2 className="h-3 w-3" />,   label: "مُنجز"          },
};

const TIMELINE_CFG: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  dispute_created:              { icon: <MessageSquare className="h-3 w-3" />, color: GREEN,    label: "فُتحت المطالبة" },
  dispute_new:                  { icon: <MessageSquare className="h-3 w-3" />, color: GREEN,    label: "مطالبة جديدة" },
  dispute_under_review:         { icon: <Eye           className="h-3 w-3" />, color: "#1D4ED8", label: "قيد المراجعة" },
  dispute_waiting_for_response: { icon: <Clock         className="h-3 w-3" />, color: "#D97706", label: "بانتظار رد" },
  dispute_resolved:             { icon: <CheckCircle2  className="h-3 w-3" />, color: "#059669", label: "محسومة" },
  dispute_closed:               { icon: <XCircle       className="h-3 w-3" />, color: "#6B7280", label: "مغلقة" },
  admin_decision_accept:        { icon: <ThumbsUp      className="h-3 w-3" />, color: "#059669", label: "قرار: قُبلت" },
  admin_decision_reject:        { icon: <ThumbsDown    className="h-3 w-3" />, color: "#DC2626", label: "قرار: رُفضت" },
  admin_decision_request_info:  { icon: <HelpCircle    className="h-3 w-3" />, color: "#D97706", label: "طلب معلومات" },
  admin_decision_under_review:  { icon: <Eye           className="h-3 w-3" />, color: "#1D4ED8", label: "تحت المراجعة" },
  admin_comment:                { icon: <MessageSquare className="h-3 w-3" />, color: "#7C3AED", label: "ملاحظة إدارية" },
  claim_viewed:                 { icon: <Eye           className="h-3 w-3" />, color: "#9CA3AF", label: "فُتح الملف" },
  trust_score_updated:          { icon: <Shield        className="h-3 w-3" />, color: GOLD,      label: "تحديث درجة الثقة" },
};

function getTimelineCfg(actionType: string) {
  return TIMELINE_CFG[actionType] ?? { icon: <History className="h-3 w-3" />, color: "#9CA3AF", label: actionType };
}

function isImageUrl(url: string) {
  return /\.(jpg|jpeg|png|gif|webp|svg)($|\?)/i.test(url) || url.startsWith("data:image/");
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("ar-YE", {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}
function fmtDateShort(iso: string) {
  return new Date(iso).toLocaleDateString("ar-YE", { year: "numeric", month: "short", day: "numeric" });
}

// ── KPI Card ──────────────────────────────────────────────────────────────────

function KpiCard({ icon, label, value, color, bg, onClick }: {
  icon: React.ReactNode; label: string; value: number | string;
  color: string; bg: string; onClick?: () => void;
}) {
  return (
    <div
      className={`rounded-2xl p-4 shadow-sm flex flex-col gap-2 ${onClick ? "cursor-pointer hover:scale-[1.02] transition-transform" : ""}`}
      style={{ background: "#fff", border: `1.5px solid ${bg}` }}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <span className="text-xs font-bold" style={{ color: "#666", fontFamily: FONT }}>{label}</span>
        <div className="h-8 w-8 rounded-xl flex items-center justify-center" style={{ background: bg }}>
          <span style={{ color }}>{icon}</span>
        </div>
      </div>
      <div className="text-3xl font-extrabold tabular-nums" style={{ color, fontFamily: FONT }}>{value}</div>
    </div>
  );
}

// ── Claim Drawer ──────────────────────────────────────────────────────────────

function ClaimDrawer({
  claimId,
  onClose,
  onDecision,
}: {
  claimId: string;
  onClose: () => void;
  onDecision: () => void;
}) {
  const { toast }      = useToast();
  const queryClient    = useQueryClient();
  const commentRef     = useRef<HTMLTextAreaElement>(null);
  const isAdmin        = ["Admin", "SystemAdmin"].includes(getAdminAccountType());
  const [commentText,  setCommentText]  = useState("");
  const [confirmStep,  setConfirmStep]  = useState<{ action: DecisionAction; notes: string } | null>(null);
  const [activeSection, setActiveSection] = useState<"timeline" | "evidence" | "comms">("timeline");

  const { data, isLoading, refetch } = useQuery<ClaimDetail>({
    queryKey: ["claim-detail", claimId],
    queryFn:  () => authedFetch(`/api/claims-mgmt/${claimId}`),
    staleTime: 0,
  });

  // Log the view once when drawer opens
  useEffect(() => {
    authedFetch(`/api/claims-mgmt/${claimId}/view-log`, { method: "POST" }).catch(() => {});
  }, [claimId]);

  const decisionMutation = useMutation({
    mutationFn: ({ action, notes }: { action: DecisionAction; notes: string }) =>
      authedFetch(`/api/claims-mgmt/${claimId}/decision`, {
        method: "POST",
        body: JSON.stringify({ action, notes }),
      }),
    onSuccess: (_, { action }) => {
      const labels: Record<DecisionAction, string> = {
        accept:       "✅ تم قبول المطالبة",
        reject:       "❌ تم رفض المطالبة",
        request_info: "📋 تم طلب معلومات إضافية",
        under_review: "🔍 تم وضعها قيد المراجعة",
      };
      toast({ title: labels[action], description: "تم تسجيل القرار في سجل التدقيق." });
      setConfirmStep(null);
      refetch();
      queryClient.invalidateQueries({ queryKey: ["claims-mgmt"] });
      onDecision();
    },
    onError: (err: any) => {
      toast({ title: "خطأ", description: err?.error ?? "فشل تنفيذ الإجراء", variant: "destructive" });
    },
  });

  const commentMutation = useMutation({
    mutationFn: () =>
      authedFetch(`/api/claims-mgmt/${claimId}/comment`, {
        method: "POST",
        body: JSON.stringify({ text: commentText.trim() }),
      }),
    onSuccess: () => {
      setCommentText("");
      refetch();
      toast({ title: "تمت الإضافة", description: "تم حفظ الملاحظة في سجل التدقيق." });
    },
    onError: (err: any) => {
      toast({ title: "خطأ", description: err?.error ?? "فشل إضافة الملاحظة", variant: "destructive" });
    },
  });

  const d         = data?.dispute;
  const auditLogs = data?.auditHistory ?? [];
  const sla       = d ? SLA_CFG[d.slaStatus] : SLA_CFG.pending_action;

  // Split audit into timeline vs comms
  const timeline = auditLogs;
  const commsLogs = auditLogs.filter((e) => ["admin_comment", "admin_decision_accept", "admin_decision_reject", "admin_decision_request_info", "admin_decision_under_review"].includes(e.ActionType));
  const evidenceUrls = d?.EvidenceUrls ?? [];

  const DECISION_BTNS: { action: DecisionAction; label: string; color: string; bg: string; border: string; icon: React.ReactNode }[] = [
    { action: "accept",       label: "قبول",           color: "#065F46", bg: "#D1FAE5", border: "#6EE7B7", icon: <ThumbsUp   className="h-4 w-4" /> },
    { action: "reject",       label: "رفض",            color: "#991B1B", bg: "#FEE2E2", border: "#FCA5A5", icon: <ThumbsDown className="h-4 w-4" /> },
    { action: "request_info", label: "طلب معلومات",    color: "#92400E", bg: "#FEF3C7", border: "#FCD34D", icon: <HelpCircle className="h-4 w-4" /> },
    { action: "under_review", label: "قيد المراجعة",   color: "#1E40AF", bg: "#DBEAFE", border: "#93C5FD", icon: <Eye        className="h-4 w-4" /> },
  ];

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40"
        style={{ background: "rgba(0,0,0,0.45)" }}
        onClick={onClose}
      />

      {/* Drawer panel — slides in from right */}
      <div
        className="fixed top-0 right-0 h-full z-50 flex flex-col"
        style={{
          width: "min(540px, 98vw)",
          background: "#fff",
          boxShadow: "-4px 0 40px rgba(0,0,0,0.15)",
          fontFamily: FONT,
        }}
      >
        {/* ── Drawer Header ── */}
        <div className="flex-shrink-0 px-5 py-4 flex items-center gap-3" style={{ background: GREEN }}>
          <button onClick={onClose} className="text-white/70 hover:text-white transition-colors ml-auto order-last">
            <X className="h-5 w-5" />
          </button>
          <div className="flex-1 min-w-0">
            {isLoading ? (
              <Skeleton className="h-5 w-40 rounded-lg bg-white/20" />
            ) : (
              <>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-white text-sm">{d?.ClaimId ?? "—"}</span>
                  <span
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-xs font-bold border"
                    style={{ background: sla.badgeBg, color: sla.badgeText, borderColor: sla.badgeBorder }}
                  >
                    {sla.icon} {sla.label}
                  </span>
                </div>
                <div className="text-white/70 text-xs mt-0.5">
                  {TYPE_AR[d?.Type ?? ""] ?? d?.Type} · {STATUS_AR[d?.Status ?? ""] ?? d?.Status}
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── Party Info ── */}
        {!isLoading && d && (
          <div className="flex-shrink-0 px-5 py-3 grid grid-cols-2 gap-3" style={{ background: BG, borderBottom: "1px solid #E0EAE7" }}>
            <div className="flex items-start gap-2">
              <div className="h-7 w-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: "#E8F4F0" }}>
                <User className="h-3.5 w-3.5" style={{ color: GREEN }} />
              </div>
              <div>
                <p className="text-[10px] font-bold mb-0.5" style={{ color: "#888" }}>المدعي</p>
                <p className="text-xs font-bold">{d.ComplainantId?.FullName ?? "—"}</p>
                {d.ComplainantId?.PhoneNumber && (
                  <p className="text-[11px] font-mono" style={{ color: "#888" }}>{d.ComplainantId.PhoneNumber}</p>
                )}
              </div>
            </div>
            <div className="flex items-start gap-2">
              <div className="h-7 w-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: "#FDF5E4" }}>
                <Building2 className="h-3.5 w-3.5" style={{ color: GOLD }} />
              </div>
              <div>
                <p className="text-[10px] font-bold mb-0.5" style={{ color: "#888" }}>المدعى عليه</p>
                <p className="text-xs font-bold">{d.RespondentId?.OrganizationName ?? "—"}</p>
                {d.RespondentId?.TrustScore != null && (
                  <p className="text-[11px]" style={{ color: "#888" }}>الثقة: {d.RespondentId.TrustScore}/100</p>
                )}
              </div>
            </div>
            {/* Dates row */}
            <div className="col-span-2 flex gap-4 flex-wrap pt-1" style={{ borderTop: "1px solid #F0F4F2" }}>
              <div>
                <span className="text-[10px] font-bold" style={{ color: "#AAA" }}>تاريخ الفتح: </span>
                <span className="text-[11px]" style={{ color: "#555" }}>{fmtDateShort(d.createdAt)}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold" style={{ color: "#AAA" }}>الموعد النهائي: </span>
                <span className="text-[11px] font-semibold" style={{ color: d.slaStatus === "overdue" ? "#DC2626" : "#555" }}>
                  {fmtDateShort(d.dueDate)}
                </span>
              </div>
              {d.ResolutionDate && (
                <div>
                  <span className="text-[10px] font-bold" style={{ color: "#AAA" }}>تاريخ الحسم: </span>
                  <span className="text-[11px]" style={{ color: "#059669" }}>{fmtDateShort(d.ResolutionDate)}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Section Tabs ── */}
        <div className="flex-shrink-0 flex border-b" style={{ borderColor: "#E0EAE7" }}>
          {([
            { key: "timeline", label: "المسار الزمني",   icon: <History     className="h-3.5 w-3.5" />, count: timeline.length },
            { key: "evidence", label: "الأدلة",           icon: <Paperclip   className="h-3.5 w-3.5" />, count: evidenceUrls.length },
            { key: "comms",    label: "سجل التواصل",     icon: <MessageSquare className="h-3.5 w-3.5" />, count: commsLogs.length },
          ] as const).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveSection(tab.key)}
              className="flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-bold border-b-2 transition-colors"
              style={{
                borderColor: activeSection === tab.key ? GREEN : "transparent",
                color:       activeSection === tab.key ? GREEN : "#888",
                fontFamily:  FONT,
              }}
            >
              {tab.icon} {tab.label}
              {tab.count > 0 && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[10px] font-bold"
                  style={{
                    background: activeSection === tab.key ? GREEN : "#F0F4F2",
                    color:      activeSection === tab.key ? "#fff" : "#888",
                  }}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Scrollable Body ── */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-5 space-y-3">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-xl" />)}
            </div>
          ) : (
            <div className="p-5">
              {/* ─ Timeline ─ */}
              {activeSection === "timeline" && (
                <div className="space-y-0">
                  {timeline.length === 0 ? (
                    <p className="text-sm text-center py-8" style={{ color: "#AAA" }}>لا توجد سجلات بعد</p>
                  ) : (
                    <ol className="relative" style={{ borderRight: "2px solid #E0EAE7", marginRight: "10px" }}>
                      {timeline.map((entry, i) => {
                        const cfg = getTimelineCfg(entry.ActionType);
                        return (
                          <li key={entry._id} className="mb-4 pr-6 relative">
                            {/* Dot */}
                            <span
                              className="absolute flex items-center justify-center rounded-full"
                              style={{
                                right: "-10px", top: "2px",
                                width: "20px", height: "20px",
                                background: cfg.color, color: "#fff",
                              }}
                            >
                              {cfg.icon}
                            </span>
                            <div className="rounded-xl p-3" style={{ background: BG, border: "1px solid #E8EDEB" }}>
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-xs font-bold" style={{ color: cfg.color }}>{cfg.label}</span>
                                <span className="text-[10px] flex-shrink-0" style={{ color: "#AAA" }}>{fmtDate(entry.createdAt)}</span>
                              </div>
                              {entry.Description && (
                                <p className="text-[11px] mt-1 leading-relaxed" style={{ color: "#555" }}>
                                  {entry.Description}
                                </p>
                              )}
                              {entry.AdminNotes && (
                                <p className="text-[11px] mt-1 italic" style={{ color: "#888" }}>{entry.AdminNotes}</p>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
              )}

              {/* ─ Evidence Gallery ─ */}
              {activeSection === "evidence" && (
                <div>
                  {evidenceUrls.length === 0 ? (
                    <div className="text-center py-12">
                      <Paperclip className="h-10 w-10 mx-auto mb-3" style={{ color: "#CCC" }} />
                      <p className="text-sm font-bold" style={{ color: "#888" }}>لا توجد أدلة مرفقة</p>
                      <p className="text-xs mt-1" style={{ color: "#BBB" }}>لم يُرفق أي مستند أو صورة مع هذه المطالبة</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {evidenceUrls.map((url, i) => (
                        <div
                          key={i}
                          className="rounded-xl overflow-hidden border"
                          style={{ borderColor: "#E0EAE7" }}
                        >
                          {isImageUrl(url) ? (
                            <a href={url} target="_blank" rel="noopener noreferrer" className="block">
                              <img
                                src={url}
                                alt={`دليل ${i + 1}`}
                                className="w-full object-cover"
                                style={{ maxHeight: "140px" }}
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).style.display = "none";
                                  (e.currentTarget.parentElement as HTMLElement).classList.add("p-4");
                                }}
                              />
                              <div className="px-2 py-1.5 flex items-center gap-1.5" style={{ background: BG }}>
                                <ImageIcon className="h-3 w-3 flex-shrink-0" style={{ color: GREEN }} />
                                <span className="text-[10px] truncate" style={{ color: "#555" }}>
                                  صورة {i + 1}
                                </span>
                              </div>
                            </a>
                          ) : (
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors"
                              style={{ textDecoration: "none" }}
                            >
                              <div className="h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "#E8F4F0" }}>
                                <FileText className="h-5 w-5" style={{ color: GREEN }} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold truncate" style={{ color: "#333" }}>
                                  مستند {i + 1}
                                </p>
                                <p className="text-[10px] truncate" style={{ color: "#888" }}>{url.split("/").pop()}</p>
                              </div>
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ─ Communication Log ─ */}
              {activeSection === "comms" && (
                <div className="space-y-4">
                  {/* Existing comments/decisions */}
                  {commsLogs.length === 0 ? (
                    <div className="text-center py-6">
                      <MessageSquare className="h-8 w-8 mx-auto mb-2" style={{ color: "#CCC" }} />
                      <p className="text-sm" style={{ color: "#AAA" }}>لا توجد مراسلات إدارية بعد</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {commsLogs.map((entry) => {
                        const cfg = getTimelineCfg(entry.ActionType);
                        const isDecision = entry.ActionType.startsWith("admin_decision");
                        return (
                          <div
                            key={entry._id}
                            className="rounded-xl p-3 border-r-4"
                            style={{
                              background: isDecision ? BG : "#F5F0FF",
                              borderRightColor: cfg.color,
                              border: `1px solid ${isDecision ? "#E0EAE7" : "#DDD6FE"}`,
                              borderRightWidth: "4px",
                            }}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-bold" style={{ color: cfg.color }}>{cfg.label}</span>
                              <span className="text-[10px]" style={{ color: "#AAA" }}>{fmtDate(entry.createdAt)}</span>
                            </div>
                            <p className="text-xs leading-relaxed" style={{ color: "#444" }}>{entry.Description}</p>
                            {entry.AdminNotes && (
                              <p className="text-[11px] mt-1 italic" style={{ color: "#888" }}>{entry.AdminNotes}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Add comment */}
                  <div className="rounded-xl border p-3 space-y-2" style={{ borderColor: "#E0EAE7", background: "#fff" }}>
                    <p className="text-xs font-bold" style={{ color: "#888" }}>إضافة ملاحظة إدارية</p>
                    <textarea
                      ref={commentRef}
                      rows={3}
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="أدخل ملاحظة أو تعليقاً يُسجَّل في سجل التدقيق..."
                      className="w-full rounded-xl border px-3 py-2 text-sm resize-none outline-none focus:ring-1"
                      style={{ fontFamily: FONT, borderColor: "#D1D5DB", direction: "rtl" }}
                    />
                    <div className="flex justify-end">
                      <button
                        onClick={() => commentMutation.mutate()}
                        disabled={commentText.trim().length < 3 || commentMutation.isPending}
                        className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white transition-opacity disabled:opacity-40"
                        style={{ background: GREEN, fontFamily: FONT }}
                      >
                        <Send className="h-3.5 w-3.5" />
                        {commentMutation.isPending ? "جاري الحفظ..." : "إرسال"}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Decision Footer (Admin only) ── */}
        {isAdmin && d && !["resolved", "closed"].includes(d.Status) && (
          <div className="flex-shrink-0 border-t" style={{ borderColor: "#E0EAE7", background: "#fff" }}>
            {confirmStep ? (
              /* Confirmation step */
              <div className="p-4 space-y-3" style={{ background: BG }}>
                <p className="text-xs font-bold" style={{ color: "#555" }}>
                  تأكيد الإجراء: {
                    confirmStep.action === "accept"       ? "✅ قبول المطالبة" :
                    confirmStep.action === "reject"       ? "❌ رفض المطالبة — سيُخصم من درجة الثقة" :
                    confirmStep.action === "request_info" ? "📋 طلب معلومات" :
                                                           "🔍 وضع قيد المراجعة"
                  }
                </p>
                {confirmStep.action === "reject" && (
                  <p className="text-[11px] rounded-lg px-3 py-2 font-semibold" style={{ background: "#FEE2E2", color: "#991B1B" }}>
                    ⚠️ سيؤدي الرفض إلى تطبيق خصم درجة الثقة على الجهة المدعى عليها وقد يُعلّق حسابها.
                  </p>
                )}
                <textarea
                  rows={2}
                  value={confirmStep.notes}
                  onChange={(e) => setConfirmStep((p) => p ? { ...p, notes: e.target.value } : null)}
                  placeholder="ملاحظات القرار (اختيارية)..."
                  className="w-full rounded-xl border px-3 py-2 text-sm resize-none outline-none"
                  style={{ fontFamily: FONT, borderColor: "#D1D5DB", direction: "rtl" }}
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => decisionMutation.mutate({ action: confirmStep.action, notes: confirmStep.notes })}
                    disabled={decisionMutation.isPending}
                    className="flex-1 rounded-xl py-2.5 text-sm font-bold text-white transition-opacity disabled:opacity-50"
                    style={{ background: confirmStep.action === "reject" ? "#DC2626" : GREEN, fontFamily: FONT }}
                  >
                    {decisionMutation.isPending ? "جاري التنفيذ..." : "تأكيد"}
                  </button>
                  <button
                    onClick={() => setConfirmStep(null)}
                    className="rounded-xl px-5 py-2.5 text-sm font-bold border"
                    style={{ fontFamily: FONT, borderColor: "#D1D5DB", color: "#555" }}
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            ) : (
              /* Decision buttons */
              <div className="p-4">
                <p className="text-[10px] font-bold mb-2.5" style={{ color: "#999" }}>اتخاذ قرار (محفوظ في سجل التدقيق)</p>
                <div className="grid grid-cols-2 gap-2">
                  {DECISION_BTNS.map((btn) => (
                    <button
                      key={btn.action}
                      onClick={() => setConfirmStep({ action: btn.action, notes: "" })}
                      className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold border transition-all hover:shadow-sm"
                      style={{ background: btn.bg, color: btn.color, borderColor: btn.border, fontFamily: FONT }}
                    >
                      {btn.icon} {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Resolved banner */}
        {d && ["resolved", "closed"].includes(d.Status) && (
          <div className="flex-shrink-0 px-5 py-3 flex items-center gap-2" style={{ background: "#D1FAE5", borderTop: "1px solid #A7F3D0" }}>
            <CheckCircle2 className="h-4 w-4" style={{ color: "#065F46" }} />
            <span className="text-xs font-bold" style={{ color: "#065F46", fontFamily: FONT }}>
              المطالبة {d.Status === "closed" ? "مغلقة" : "محسومة"} —
              {d.ResolutionDecision === "AgainstMerchant"    ? " ضد التاجر" :
               d.ResolutionDecision === "InFavorOfMerchant"  ? " لصالح التاجر" : " بدون حكم"}
            </span>
          </div>
        )}
      </div>
    </>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function ClaimsManagementTab() {
  const [slaFilter,    setSlaFilter]    = useState<"all" | "overdue" | "pending_action" | "resolved">("all");
  const [typeFilter,   setTypeFilter]   = useState("all");
  const [search,       setSearch]       = useState("");
  const [searchInput,  setSearchInput]  = useState("");
  const [page,         setPage]         = useState(1);
  const [openClaimId,  setOpenClaimId]  = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<ListResponse>({
    queryKey: ["claims-mgmt", page, slaFilter, typeFilter, search],
    queryFn:  () => {
      const params = new URLSearchParams({
        page: String(page), limit: "20", slaFilter,
        ...(typeFilter !== "all" && { type: typeFilter }),
        ...(search && { search }),
      });
      return authedFetch(`/api/claims-mgmt?${params}`);
    },
  });

  const items = data?.items ?? [];
  const kpi   = data?.kpi;

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const closeDrawer = useCallback(() => setOpenClaimId(null), []);

  const SLA_FILTERS: { key: typeof slaFilter; label: string; color: string; bg: string }[] = [
    { key: "all",            label: "الكل",          color: "#555",    bg: "#EDF2F0"  },
    { key: "overdue",        label: "🔴 متأخر",       color: "#B91C1C", bg: "#FEE2E2"  },
    { key: "pending_action", label: "🟡 قيد الإجراء", color: "#92400E", bg: "#FEF3C7"  },
    { key: "resolved",       label: "🟢 منجز",        color: "#065F46", bg: "#D1FAE5"  },
  ];

  return (
    <div className="space-y-5" style={{ fontFamily: FONT }}>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-3 gap-3">
        <KpiCard
          icon={<MessageSquare className="h-4 w-4" />}
          label="إجمالي المطالبات"
          value={kpi?.total ?? "—"} color={GREEN} bg="#E8F4F0"
        />
        <KpiCard
          icon={<AlertOctagon className="h-4 w-4" />}
          label="متأخرة عن SLA"
          value={kpi?.overdue ?? "—"} color="#DC2626" bg="#FEE2E2"
          onClick={() => { setSlaFilter("overdue"); setPage(1); }}
        />
        <KpiCard
          icon={<Clock className="h-4 w-4" />}
          label="نشطة (قيد الإجراء)"
          value={kpi?.active ?? "—"} color="#D97706" bg="#FEF3C7"
          onClick={() => { setSlaFilter("pending_action"); setPage(1); }}
        />
      </div>

      {/* ── Filter bar ── */}
      <div className="rounded-2xl p-4 space-y-3" style={{ background: "#fff", border: "1px solid #E0EAE7" }}>
        <div className="flex flex-wrap gap-2 items-center">
          {/* Search */}
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: "#AAA" }} />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="بحث برقم المطالبة أو اسم الطرف..."
              className="w-full rounded-xl border px-3 py-2 pr-9 text-sm outline-none focus:ring-1"
              style={{ fontFamily: FONT, borderColor: "#D1D5DB", direction: "rtl" }}
            />
          </div>
          {/* Type filter */}
          <select
            value={typeFilter}
            onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
            className="rounded-xl border px-3 py-2 text-sm outline-none"
            style={{ fontFamily: FONT, borderColor: "#D1D5DB", direction: "rtl" }}
          >
            <option value="all">كل الأنواع</option>
            <option value="damage">ضرر</option>
            <option value="delay">تأخير</option>
            <option value="misrepresentation">تضليل</option>
          </select>
        </div>

        {/* SLA status pills */}
        <div className="flex gap-2 flex-wrap items-center">
          {SLA_FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => { setSlaFilter(f.key); setPage(1); }}
              className="rounded-xl px-3 py-1.5 text-xs font-bold border transition-all"
              style={{
                background:  slaFilter === f.key ? f.bg   : "#F9F9F9",
                color:       slaFilter === f.key ? f.color : "#888",
                borderColor: slaFilter === f.key ? f.color : "#E0E0E0",
                fontFamily: FONT,
              }}
            >
              {f.label}
            </button>
          ))}
          {(slaFilter !== "all" || typeFilter !== "all" || search) && (
            <button
              onClick={() => { setSlaFilter("all"); setTypeFilter("all"); setSearchInput(""); setSearch(""); setPage(1); }}
              className="flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold border"
              style={{ borderColor: "#D1D5DB", color: "#888", fontFamily: FONT }}
            >
              <RotateCcw className="h-3 w-3" /> إعادة تعيين
            </button>
          )}
        </div>
      </div>

      {/* ── Table ── */}
      <div className="rounded-2xl overflow-hidden shadow-sm" style={{ border: "1px solid #E0EAE7" }}>
        {/* Header row */}
        <div
          className="hidden sm:grid gap-3 px-5 py-3 text-xs font-bold tracking-wide"
          style={{
            background: GREEN, color: "rgba(255,255,255,0.85)", fontFamily: FONT,
            gridTemplateColumns: "2fr 2fr 2fr 1fr 1fr auto",
          }}
        >
          <div>رقم المطالبة / النوع</div>
          <div>المدعي</div>
          <div>الجهة المدعى عليها</div>
          <div className="text-center">الحالة</div>
          <div className="text-center">الموعد النهائي</div>
          <div className="text-center">إجراء</div>
        </div>

        {isLoading ? (
          <div className="bg-white p-5 space-y-3">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white p-12 text-center flex flex-col items-center" style={{ fontFamily: FONT }}>
            <Filter className="h-10 w-10 mb-3" style={{ color: "#CCC" }} />
            <p className="text-sm font-bold" style={{ color: "#888" }}>لا توجد مطالبات مطابقة</p>
            <p className="text-xs mt-1" style={{ color: "#BBB" }}>جرّب تعديل معايير البحث أو الفلتر</p>
          </div>
        ) : (
          <div className="bg-white divide-y" style={{ borderColor: "#F0F4F2" }}>
            {items.map((claim) => {
              const sla     = SLA_CFG[claim.slaStatus];
              const isOpen  = openClaimId === claim._id;

              return (
                <div
                  key={claim._id}
                  className="relative flex flex-col sm:grid gap-3 sm:items-center px-5 py-4 cursor-pointer transition-colors hover:bg-[#FAFCFB]"
                  style={{
                    gridTemplateColumns: "2fr 2fr 2fr 1fr 1fr auto",
                    background: isOpen ? "#F0F9F5" : sla.rowBg,
                    borderLeft: `3px solid ${sla.leftBorder}`,
                  }}
                  onClick={() => setOpenClaimId(claim._id)}
                >
                  {/* ClaimID + Type */}
                  <div>
                    <span className="font-mono font-bold text-sm" style={{ color: GREEN }}>{claim.ClaimId}</span>
                    <div className="mt-0.5">
                      <span className="text-[11px] px-2 py-0.5 rounded-md font-bold" style={{ background: "#E8F4F0", color: GREEN }}>
                        {TYPE_AR[claim.Type] ?? claim.Type}
                      </span>
                    </div>
                  </div>

                  {/* Complainant */}
                  <div>
                    <p className="text-sm font-semibold">{claim.ComplainantId?.FullName ?? "—"}</p>
                    {claim.ComplainantId?.PhoneNumber && (
                      <p className="text-[11px] font-mono" style={{ color: "#888" }}>{claim.ComplainantId.PhoneNumber}</p>
                    )}
                  </div>

                  {/* Respondent */}
                  <div>
                    <p className="text-sm font-semibold">{claim.RespondentId?.OrganizationName ?? "—"}</p>
                    {claim.RespondentId?.TrustScore != null && (
                      <p className="text-[11px]" style={{ color: "#888" }}>الثقة: {claim.RespondentId.TrustScore}/100</p>
                    )}
                  </div>

                  {/* Status badge */}
                  <div className="sm:text-center flex sm:justify-center items-center gap-1.5">
                    <span className="sm:hidden text-xs font-bold" style={{ color: "#AAA", minWidth: "50px" }}>الحالة:</span>
                    <span
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold border"
                      style={{ background: sla.badgeBg, color: sla.badgeText, borderColor: sla.badgeBorder }}
                    >
                      {sla.icon} {sla.label}
                    </span>
                  </div>

                  {/* Due Date */}
                  <div className="sm:text-center">
                    <span className="sm:hidden text-xs font-bold" style={{ color: "#AAA" }}>الموعد: </span>
                    <span
                      className="text-xs font-semibold tabular-nums"
                      style={{ color: claim.slaStatus === "overdue" ? "#DC2626" : "#555" }}
                    >
                      {fmtDateShort(claim.dueDate)}
                    </span>
                    {claim.slaStatus === "overdue" && (
                      <div className="text-[10px] font-bold" style={{ color: "#DC2626" }}>منتهي الصلاحية</div>
                    )}
                  </div>

                  {/* Action */}
                  <div className="flex sm:justify-end">
                    <button
                      className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold border transition-colors"
                      style={{
                        background: isOpen ? GREEN : "#E8F4F0",
                        color:      isOpen ? "#fff" : GREEN,
                        borderColor: "#A3CCBF",
                        fontFamily: FONT,
                      }}
                      onClick={(e) => { e.stopPropagation(); setOpenClaimId(isOpen ? null : claim._id); }}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{isOpen ? "إغلاق" : "عرض"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {data && data.pages > 1 && (
          <div className="bg-white px-5 py-3 flex items-center justify-between border-t" style={{ borderColor: "#F0F4F2" }}>
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold border disabled:opacity-40"
              style={{ fontFamily: FONT, borderColor: "#E0E0E0", color: GREEN }}
            >
              <ChevronRight className="h-3.5 w-3.5" /> السابق
            </button>
            <span className="text-xs" style={{ color: "#888", fontFamily: FONT }}>
              صفحة {page} من {data.pages} · ({data.total} مطالبة)
            </span>
            <button
              disabled={page >= data.pages}
              onClick={() => setPage((p) => p + 1)}
              className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold border disabled:opacity-40"
              style={{ fontFamily: FONT, borderColor: "#E0E0E0", color: GREEN }}
            >
              التالي <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* ── Drawer ── */}
      {openClaimId && (
        <ClaimDrawer
          claimId={openClaimId}
          onClose={closeDrawer}
          onDecision={() => {
            queryClient.invalidateQueries({ queryKey: ["claims-mgmt"] });
          }}
        />
      )}
    </div>
  );
}
