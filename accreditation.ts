/**
 * Accreditation workflow metadata — single source of truth for the admin UI.
 *
 * Mirrors the server-side state machine in
 * artifacts/api-server/src/routes/accreditationRequests.ts. The `allowedFrom` arrays
 * MUST stay in sync with the server's ALLOWED_FROM guard, and the `page`/`action`
 * pairs MUST match the requirePermission() gate on each route so the UI only ever
 * offers actions the caller is actually authorized (and the server will accept).
 */

export type AccreditationStatus =
  | "Pending"
  | "Approved"
  | "Rejected"
  | "PreliminaryAccepted"
  | "AwaitingCompletion"
  | "UnderEvaluation"
  | "Evaluated"
  | "PendingFinalAccreditation"
  | "Accredited"
  | "Suspended"
  | "Withdrawn";

export interface StatusMeta {
  label: string;
  icon: string;
  bg: string;
  border: string;
  text: string;
}

export const STATUS_META: Record<AccreditationStatus, StatusMeta> = {
  Pending:                   { label: "قيد المراجعة",              icon: "⏳", bg: "#FEF3C7", border: "#FCD34D", text: "#92400E" },
  PreliminaryAccepted:       { label: "مقبول مبدئياً",             icon: "🔎", bg: "#DBEAFE", border: "#93C5FD", text: "#1E40AF" },
  AwaitingCompletion:        { label: "بانتظار استكمال البيانات",  icon: "📝", bg: "#FEF3C7", border: "#FCD34D", text: "#92400E" },
  UnderEvaluation:           { label: "قيد التقييم",               icon: "🧪", bg: "#E0E7FF", border: "#A5B4FC", text: "#3730A3" },
  Evaluated:                 { label: "تم التقييم",                icon: "📊", bg: "#CCFBF1", border: "#5EEAD4", text: "#115E59" },
  PendingFinalAccreditation: { label: "بانتظار الاعتماد النهائي",  icon: "🏁", bg: "#EDE9FE", border: "#C4B5FD", text: "#5B21B6" },
  Accredited:                { label: "معتمد",                     icon: "✅", bg: "#D1FAE5", border: "#6EE7B7", text: "#065F46" },
  Approved:                  { label: "معتمد",                     icon: "✅", bg: "#D1FAE5", border: "#6EE7B7", text: "#065F46" },
  Rejected:                  { label: "مرفوض",                     icon: "❌", bg: "#FEE2E2", border: "#FCA5A5", text: "#7F1D1D" },
  Suspended:                 { label: "اعتماد معلّق",              icon: "⏸️", bg: "#FFEDD5", border: "#FDBA74", text: "#9A3412" },
  Withdrawn:                 { label: "اعتماد مسحوب",              icon: "🚫", bg: "#F3F4F6", border: "#D1D5DB", text: "#374151" },
};

export function statusMeta(status: string): StatusMeta {
  return STATUS_META[status as AccreditationStatus] ?? {
    label: status, icon: "•", bg: "#F3F4F6", border: "#D1D5DB", text: "#374151",
  };
}

// ── Review stages (progress stepper) ────────────────────────────────────────────
export interface ReviewStage { key: string; label: string; }

export const REVIEW_STAGES: ReviewStage[] = [
  { key: "submitted",   label: "تقديم الطلب" },
  { key: "preliminary", label: "قبول مبدئي" },
  { key: "evaluation",  label: "التقييم" },
  { key: "final",       label: "الاعتماد النهائي" },
  { key: "issued",      label: "إصدار الاعتماد" },
];

/**
 * The stepper index a status has *reached* (0-based over REVIEW_STAGES).
 * Terminal negative outcomes (Rejected/Withdrawn) return -1 so the caller can
 * render them distinctly rather than as forward progress.
 */
export function stageIndexForStatus(status: string): number {
  switch (status as AccreditationStatus) {
    case "Pending":                   return 0;
    case "AwaitingCompletion":        return 0;
    case "PreliminaryAccepted":       return 1;
    case "UnderEvaluation":           return 2;
    case "Evaluated":                 return 2;
    case "PendingFinalAccreditation": return 3;
    case "Accredited":
    case "Approved":                  return 4;
    case "Suspended":                 return 4;
    case "Rejected":
    case "Withdrawn":                 return -1;
    default:                          return 0;
  }
}

// ── Workflow actions ────────────────────────────────────────────────────────────
export type ActionTone = "primary" | "gold" | "danger" | "neutral";

export interface ActionDef {
  /** endpoint suffix: POST /api/admin/accreditations/:id/<key> */
  key: string;
  label: string;
  icon: string;
  tone: ActionTone;
  /** RBAC gate — must match the server's requirePermission() on the route. */
  page: "accreditation-requests" | "evaluations";
  action: "edit" | "approve" | "delete";
  requiresNotes?: boolean;
  requiresEvaluator?: boolean;
  requiresScore?: boolean;
  allowedFrom: AccreditationStatus[];
  /** Optional confirmation prompt for destructive/irreversible transitions. */
  confirm?: string;
}

export const ACTIONS: ActionDef[] = [
  {
    key: "preliminary-accept", label: "قبول مبدئي", icon: "🔎", tone: "primary",
    page: "accreditation-requests", action: "edit",
    allowedFrom: ["Pending", "AwaitingCompletion"],
  },
  {
    key: "request-completion", label: "طلب استكمال بيانات", icon: "📝", tone: "gold",
    page: "accreditation-requests", action: "edit", requiresNotes: true,
    allowedFrom: ["Pending", "PreliminaryAccepted", "UnderEvaluation", "Evaluated", "PendingFinalAccreditation"],
  },
  {
    key: "assign-evaluation", label: "تحويل للتقييم", icon: "🧪", tone: "primary",
    page: "accreditation-requests", action: "edit", requiresEvaluator: true,
    allowedFrom: ["Pending", "PreliminaryAccepted", "AwaitingCompletion", "UnderEvaluation"],
  },
  {
    key: "submit-evaluation", label: "تسجيل نتيجة التقييم", icon: "📊", tone: "primary",
    page: "evaluations", action: "edit", requiresScore: true,
    allowedFrom: ["UnderEvaluation"],
  },
  {
    key: "to-final", label: "تحويل للاعتماد النهائي", icon: "🏁", tone: "primary",
    page: "accreditation-requests", action: "edit",
    allowedFrom: ["Pending", "PreliminaryAccepted", "Evaluated", "UnderEvaluation"],
  },
  {
    key: "reject", label: "رفض مع سبب", icon: "❌", tone: "danger",
    page: "accreditation-requests", action: "approve", requiresNotes: true,
    allowedFrom: ["Pending", "PreliminaryAccepted", "AwaitingCompletion", "UnderEvaluation", "Evaluated", "PendingFinalAccreditation"],
  },
  {
    key: "issue", label: "إصدار الاعتماد", icon: "🏅", tone: "gold",
    page: "accreditation-requests", action: "approve",
    allowedFrom: ["Pending", "PendingFinalAccreditation"],
    confirm: "سيتم إصدار الاعتماد رسمياً وتحديث حالة المنشأة. هل تريد المتابعة؟",
  },
  {
    key: "suspend", label: "تعليق الاعتماد", icon: "⏸️", tone: "danger",
    page: "accreditation-requests", action: "approve", requiresNotes: true,
    allowedFrom: ["Accredited", "Approved"],
    confirm: "سيتم تعليق اعتماد المنشأة مؤقتاً. هل تريد المتابعة؟",
  },
  {
    key: "reinstate", label: "إعادة تفعيل الاعتماد", icon: "🔄", tone: "primary",
    page: "accreditation-requests", action: "approve",
    allowedFrom: ["Suspended"],
  },
  {
    key: "withdraw", label: "سحب الاعتماد", icon: "🚫", tone: "danger",
    page: "accreditation-requests", action: "delete", requiresNotes: true,
    allowedFrom: ["Accredited", "Approved", "Suspended"],
    confirm: "سيتم سحب اعتماد المنشأة نهائياً. لا يتم حذف أي بيانات، لكن هذا الإجراء يُلغي الاعتماد. هل تريد المتابعة؟",
  },
];

export type PermChecker = (page: string, action: string) => boolean;

/** Actions available for a request's current status AND the caller's permissions. */
export function availableActions(status: string, can: PermChecker): ActionDef[] {
  return ACTIONS.filter(
    (a) => a.allowedFrom.includes(status as AccreditationStatus) && can(a.page, a.action),
  );
}

// ── Status filter groups for the list ───────────────────────────────────────────
export interface StatusFilter { key: string; label: string; statuses: AccreditationStatus[] | null; }

export const STATUS_FILTERS: StatusFilter[] = [
  { key: "all",                label: "الكل",              statuses: null },
  { key: "Pending",            label: "قيد المراجعة",       statuses: ["Pending"] },
  { key: "PreliminaryAccepted",label: "مقبول مبدئياً",      statuses: ["PreliminaryAccepted"] },
  { key: "AwaitingCompletion", label: "استكمال بيانات",     statuses: ["AwaitingCompletion"] },
  { key: "UnderEvaluation",    label: "قيد التقييم",        statuses: ["UnderEvaluation"] },
  { key: "Evaluated",          label: "تم التقييم",         statuses: ["Evaluated"] },
  { key: "PendingFinalAccreditation", label: "اعتماد نهائي", statuses: ["PendingFinalAccreditation"] },
  { key: "Accredited",         label: "معتمد",             statuses: ["Accredited"] },
  { key: "Suspended",          label: "معلّق",              statuses: ["Suspended"] },
  { key: "Rejected",           label: "مرفوض",             statuses: ["Rejected"] },
  { key: "Withdrawn",          label: "مسحوب",              statuses: ["Withdrawn"] },
];

// ── Shared request types (server response shapes) ────────────────────────────────
export interface AccreditationActionLogEntry {
  Action: string;
  ActorName: string;
  ActorRole: string;
  FromStatus: string;
  ToStatus: string;
  Notes: string;
  At: string;
}

export interface AccreditationOrg {
  _id: string;
  OrganizationName: string;
  TradeName?: string;
  OrganizationType: string;
  TrustScore: number;
  Status: string;
  IsAccredited?: boolean;
  AccreditationType?: string | null;
  Phone?: string;
  Email?: string;
  Address?: string;
}

export interface AccreditationOwner {
  _id: string;
  FullName: string;
  Mobile?: string;
  Email?: string | null;
  Governorate?: string;
  City?: string;
}

export interface AccreditationRequest {
  _id: string;
  CertificationType: "Standard" | "Professional";
  TradeLicenseBase64?: string;
  TradeLicenseFileName: string;
  TradeLicenseMimeType: string;
  Status: AccreditationStatus;
  AdminNotes: string;
  SAReadinessScore: number;
  SATrustScore: number;
  SARiskLevel: string;
  createdAt: string;
  ReviewedAt: string | null;
  AssignedEvaluatorID?: string | null;
  EvaluationNotes?: string;
  EvaluationScore?: number | null;
  EvaluationSubmittedAt?: string | null;
  ActionLog?: AccreditationActionLogEntry[];
  LastActionAt?: string | null;
  organization: AccreditationOrg | null;
  owner?: AccreditationOwner | null;
  assignedEvaluator?: { _id: string; FullName: string } | null;
}

export interface AccreditationReport {
  total: number;
  underReview: number;
  awaitingCompletion: number;
  accepted: number;
  rejected: number;
  accredited: number;
  suspended: number;
  withdrawn: number;
  byStatus: Record<string, number>;
}
