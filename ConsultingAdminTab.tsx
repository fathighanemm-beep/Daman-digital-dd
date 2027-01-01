import React, { useState, useMemo } from "react";
import { useLocation } from "wouter";
import {
  Search, LogOut, Users, Clock, Filter, CheckCircle2, AlertCircle,
  TrendingUp, Award, FileText, ChevronDown, ChevronUp, MessageSquare, GraduationCap, Plus, Trash2, Eye, EyeOff, Lightbulb, UserCheck, ShoppingBag, ToggleLeft, ToggleRight, BarChart2, KeyRound, X, Home,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useGetAdminOrganizations, Organization } from "@workspace/api-client-react";
import {
  apiFetch,
  clearTokens,
  getRefreshToken,
} from "@/lib/auth";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { GREEN, GOLD, LIGHT_GOLD, BG, TEXT, FONT, LOGO_SRC, ORG_TYPE_AR, authedFetch } from "@/lib/dashboard-shared";
import { ScoreBadge, SignedBadge, PendingBadge, StatusBadge } from "@/components/admin-badges";

export const CONSULTING_TRACK_LABELS: Record<string, string> = {
  "digital-transformation": "التحول الرقمي",
  "ecommerce-launch":       "إطلاق متجر إلكتروني",
  "digital-marketing":      "التسويق الإلكتروني",
  "cybersecurity":          "الأمن السيبراني",
  "consumer-compliance":    "امتثال حقوق المستهلك",
  "trust-certification":    "شهادة الثقة الرقمية",
};

export const CONSULTING_STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  Pending:    { label: "قيد المراجعة", color: "#92400E", bg: "#FEF3C7" },
  Scheduled:  { label: "مجدولة",       color: "#1e40af", bg: "#DBEAFE" },
  InProgress: { label: "جارية",        color: "#065F46", bg: "#D1FAE5" },
  Completed:  { label: "مكتملة",       color: "#065F46", bg: "#D1FAE5" },
  Cancelled:  { label: "ملغاة",        color: "#7F1D1D", bg: "#FEE2E2" },
};

export const CONSULTING_STATUS_OPTIONS = [
  { value: "all",       label: "الكل" },
  { value: "Pending",   label: "قيد المراجعة" },
  { value: "Scheduled", label: "مجدولة" },
  { value: "InProgress",label: "جارية" },
  { value: "Completed", label: "مكتملة" },
  { value: "Cancelled", label: "ملغاة" },
];

export interface ConsultingRequestAdmin {
  _id: string;
  FullName: string;
  Mobile: string;
  OrganizationName: string;
  Track: string;
  Description: string;
  PreferredSlot: string;
  Status: string;
  ExpertName: string;
  AdminNotes: string;
  ScheduledDate: string;
  createdAt: string;
}

export function ConsultingAdminTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expertInputs, setExpertInputs] = useState<Record<string, string>>({});
  const [dateInputs, setDateInputs] = useState<Record<string, string>>({});
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery<{
    requests: ConsultingRequestAdmin[];
    summary: { total: number; pending: number; scheduled: number; completed: number };
  }>({
    queryKey: ["admin-consulting", statusFilter],
    queryFn: () => authedFetch(`/api/admin/consulting/requests?status=${statusFilter}`),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<ConsultingRequestAdmin> }) =>
      authedFetch(`/api/admin/consulting/requests/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-consulting"] });
      toast({ title: "تم تحديث الطلب" });
    },
  });

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold" style={{ color: TEXT, fontFamily: FONT }}>إدارة الاستشارات الرقمية</h2>
          <p className="text-xs mt-0.5" style={{ color: "#888", fontFamily: FONT }}>
            {summary?.total ?? 0} طلب · {summary?.pending ?? 0} معلق · {summary?.scheduled ?? 0} مجدول
          </p>
        </div>
      </div>

      {/* Summary chips */}
      {summary && (
        <div className="flex flex-wrap gap-3">
          {[
            { label: "إجمالي الطلبات", value: summary.total, bg: "#E8F4F0", color: GREEN },
            { label: "قيد المراجعة",   value: summary.pending, bg: "#FEF3C7", color: "#92400E" },
            { label: "مجدولة",          value: summary.scheduled, bg: "#DBEAFE", color: "#1e40af" },
            { label: "مكتملة",          value: summary.completed, bg: "#D1FAE5", color: "#065F46" },
          ].map(s => (
            <div key={s.label} className="rounded-xl px-4 py-2 text-sm font-bold flex items-center gap-2"
              style={{ background: s.bg, color: s.color, fontFamily: FONT }}>
              <span className="text-xl font-extrabold">{s.value}</span>
              <span className="font-semibold text-xs">{s.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Status filter */}
      <div className="flex flex-wrap gap-2">
        {CONSULTING_STATUS_OPTIONS.map(opt => (
          <button
            key={opt.value}
            onClick={() => setStatusFilter(opt.value)}
            className="rounded-xl px-3 py-1.5 text-xs font-bold transition-all"
            style={{
              background: statusFilter === opt.value ? GREEN : "#F0F4F2",
              color: statusFilter === opt.value ? "#fff" : "#555",
              border: "none",
              cursor: "pointer",
              fontFamily: FONT,
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Request list */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}
        </div>
      ) : !data?.requests?.length ? (
        <div className="rounded-2xl p-12 text-center" style={{ background: "#fff", border: "1px solid #E0EAE7" }}>
          <Lightbulb className="h-10 w-10 mx-auto mb-3" style={{ color: "#CCC" }} />
          <p className="text-sm font-bold" style={{ color: "#888", fontFamily: FONT }}>لا توجد طلبات استشارة</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.requests.map(req => {
            const s = CONSULTING_STATUS_META[req.Status] ?? CONSULTING_STATUS_META["Pending"];
            const isExpanded = expandedId === req._id;
            const expertVal = expertInputs[req._id] ?? req.ExpertName ?? "";
            const dateVal = dateInputs[req._id] ?? req.ScheduledDate ?? "";
            const noteVal = noteInputs[req._id] ?? req.AdminNotes ?? "";

            return (
              <div key={req._id} className="rounded-2xl overflow-hidden" style={{ background: "#fff", border: "1px solid #E0EAE7" }}>
                {/* Header row */}
                <div
                  className="flex items-center justify-between gap-3 px-5 py-4 cursor-pointer"
                  onClick={() => setExpandedId(isExpanded ? null : req._id)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <span className="text-sm font-bold" style={{ color: TEXT, fontFamily: FONT }}>{req.FullName}</span>
                      <span className="text-xs" style={{ color: "#999", fontFamily: FONT }}>·</span>
                      <span className="text-xs" style={{ color: "#777", fontFamily: FONT }}>{req.Mobile}</span>
                      {req.OrganizationName && (
                        <>
                          <span className="text-xs" style={{ color: "#999" }}>·</span>
                          <span className="text-xs font-semibold" style={{ color: GREEN, fontFamily: FONT }}>{req.OrganizationName}</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs px-2 py-0.5 rounded-full font-bold" style={{ background: "#E8F4F0", color: GREEN, fontFamily: FONT }}>
                        {CONSULTING_TRACK_LABELS[req.Track] ?? req.Track}
                      </span>
                      <span className="text-xs" style={{ color: "#888", fontFamily: FONT }}>⏰ {req.PreferredSlot}</span>
                      <span className="text-xs" style={{ color: "#AAA", fontFamily: FONT }}>
                        {new Date(req.createdAt).toLocaleDateString("ar-YE")}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: s.bg, color: s.color, fontFamily: FONT }}>
                      {s.label}
                    </span>
                    {isExpanded ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
                  </div>
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="px-5 pb-5 space-y-4 border-t" style={{ borderColor: "#F0F4F2" }}>
                    <div className="mt-4 p-3 rounded-xl text-sm" style={{ background: "#F9FBFA", fontFamily: FONT, color: TEXT, lineHeight: 1.7 }}>
                      <span className="font-bold text-xs" style={{ color: "#888" }}>الوصف: </span>
                      {req.Description}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>اسم الخبير المعيّن</label>
                        <input
                          value={expertVal}
                          onChange={e => setExpertInputs(p => ({ ...p, [req._id]: e.target.value }))}
                          className="w-full rounded-xl px-3 py-2 text-sm"
                          style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
                          placeholder="اسم الخبير"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>تاريخ الموعد</label>
                        <input
                          value={dateVal}
                          onChange={e => setDateInputs(p => ({ ...p, [req._id]: e.target.value }))}
                          className="w-full rounded-xl px-3 py-2 text-sm"
                          style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
                          placeholder="مثال: الأحد 22 يونيو، 10:00 ص"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>ملاحظات الأدمن</label>
                      <textarea
                        value={noteVal}
                        onChange={e => setNoteInputs(p => ({ ...p, [req._id]: e.target.value }))}
                        rows={2}
                        className="w-full rounded-xl px-3 py-2 text-sm resize-none"
                        style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
                        placeholder="ملاحظات داخلية..."
                      />
                    </div>

                    {/* Status action buttons */}
                    <div className="flex flex-wrap gap-2">
                      {[
                        { key: "Scheduled",  label: "جدولة",  bg: "#DBEAFE", color: "#1e40af" },
                        { key: "InProgress", label: "تفعيل",  bg: "#D1FAE5", color: "#065F46" },
                        { key: "Completed",  label: "إتمام",  bg: "#E8F4F0", color: GREEN },
                        { key: "Cancelled",  label: "إلغاء",  bg: "#FEE2E2", color: "#B22222" },
                      ].map(a => (
                        <button
                          key={a.key}
                          onClick={() => updateMut.mutate({
                            id: req._id,
                            body: { Status: a.key as any, ExpertName: expertVal, ScheduledDate: dateVal, AdminNotes: noteVal },
                          })}
                          disabled={updateMut.isPending || req.Status === a.key}
                          className="rounded-xl px-4 py-2 text-xs font-bold transition-all"
                          style={{
                            background: a.bg, color: a.color,
                            border: `1.5px solid ${a.bg}`,
                            opacity: req.Status === a.key ? 1 : 0.85,
                            cursor: req.Status === a.key || updateMut.isPending ? "not-allowed" : "pointer",
                            fontFamily: FONT,
                            fontWeight: req.Status === a.key ? 900 : 700,
                          }}
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── CoursesTab ────────────────────────────────────────────────────────────────
