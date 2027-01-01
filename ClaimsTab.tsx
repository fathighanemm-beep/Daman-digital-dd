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

export interface ConsumerClaimRecord {
  _id: string;
  ClaimReference: string;
  ClaimantName: string;
  ClaimantPhone: string;
  MerchantName: string;
  ClaimType: string;
  ClaimAmount: number;
  ClaimDetails: string;
  EvidenceBase64?: string;
  EvidenceFileName?: string;
  EvidenceMimeType?: string;
  Status: string;
  AdminNotes: string;
  createdAt: string;
  ResolvedAt: string | null;
}

export const CLAIM_STATUS_CFG: Record<string, { label: string; bg: string; border: string; color: string }> = {
  Pending:     { label: "⏳ قيد الانتظار",  bg: "#FEF3C7", border: "#FCD34D", color: "#92400E" },
  UnderReview: { label: "🔍 تحت المراجعة", bg: "#DBEAFE", border: "#93C5FD", color: "#1E40AF" },
  Resolved:    { label: "✅ محلول",         bg: "#D1FAE5", border: "#6EE7B7", color: "#065F46" },
  Escalated:   { label: "🚨 متصاعد",        bg: "#FEE2E2", border: "#FCA5A5", color: "#7F1D1D" },
  Closed:      { label: "🔒 مغلق",          bg: "#F3F4F6", border: "#D1D5DB", color: "#6B7280" },
};

export const CLAIM_STATUS_ACTIONS = [
  { key: "UnderReview", label: "تحت المراجعة", color: "#1D4ED8", bg: "#DBEAFE" },
  { key: "Resolved",    label: "✅ محلول",       color: "#065F46", bg: "#D1FAE5" },
  { key: "Escalated",   label: "🚨 متصاعد",      color: "#7F1D1D", bg: "#FEE2E2" },
  { key: "Closed",      label: "مغلق",           color: "#374151", bg: "#F3F4F6" },
] as const;

export function ClaimsTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("Pending");
  const [expandedId, setExpandedId]     = useState<string | null>(null);
  const [notes, setNotes]               = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery<{ claims: ConsumerClaimRecord[] }>({
    queryKey: ["admin-claims", statusFilter],
    queryFn:  () => authedFetch(`/api/admin/claims${statusFilter !== "all" ? `?status=${statusFilter}` : ""}`),
    retry: false,
  });

  const updateClaim = useMutation({
    mutationFn: ({ id, Status, AdminNotes }: { id: string; Status: string; AdminNotes: string }) =>
      authedFetch(`/api/admin/claims/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ Status, AdminNotes }),
      }),
    onSuccess: (_data, vars) => {
      const labels: Record<string, string> = { Resolved: "محلول", Escalated: "متصاعد", UnderReview: "تحت المراجعة", Closed: "مغلق" };
      toast({ title: `تم التحديث: ${labels[vars.Status] ?? vars.Status}`, description: "تم تحديث حالة المطالبة بنجاح." });
      void queryClient.invalidateQueries({ queryKey: ["admin-claims"] });
    },
    onError: (err: any) => {
      toast({ title: "خطأ", description: err?.message ?? "فشل التحديث.", variant: "destructive" });
    },
  });

  const claims = data?.claims ?? [];

  const FILTERS = [
    { key: "Pending",     label: "معلقة" },
    { key: "UnderReview", label: "قيد المراجعة" },
    { key: "Resolved",    label: "محلولة" },
    { key: "Escalated",   label: "متصاعدة" },
    { key: "all",         label: "الكل" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-base font-extrabold" style={{ color: TEXT, fontFamily: FONT }}>إدارة المطالبات</h2>
        <div className="flex gap-2 flex-wrap">
          {FILTERS.map(f => (
            <button
              key={f.key}
              onClick={() => setStatusFilter(f.key)}
              className="rounded-lg px-3 py-1.5 text-xs font-bold transition-all"
              style={{
                background:  statusFilter === f.key ? GREEN : "white",
                color:       statusFilter === f.key ? "white" : "#555",
                border:      `1.5px solid ${statusFilter === f.key ? GREEN : "#E0EAE7"}`,
                fontFamily:  FONT, cursor: "pointer",
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      ) : claims.length === 0 ? (
        <div className="rounded-2xl p-12 text-center flex flex-col items-center" style={{ background: "white", border: "1px solid #E0EAE7", fontFamily: FONT }}>
          <MessageSquare className="h-12 w-12 mb-3" style={{ color: "#CCC" }} />
          <p className="text-sm font-bold" style={{ color: "#888" }}>لا توجد مطالبات</p>
          <p className="text-xs mt-1" style={{ color: "#BBB" }}>لا توجد مطالبات بهذه الحالة حالياً.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {claims.map((claim) => {
            const isExpanded = expandedId === claim._id;
            const statusCfg  = CLAIM_STATUS_CFG[claim.Status] ?? CLAIM_STATUS_CFG.Pending;
            const hasEvidence = !!(claim.EvidenceBase64 && claim.EvidenceFileName);
            const isImage     = claim.EvidenceMimeType?.startsWith("image/");
            const noteVal     = notes[claim._id] ?? claim.AdminNotes;

            return (
              <div key={claim._id} className="rounded-2xl overflow-hidden shadow-sm" style={{ background: "#fff", border: "1px solid #E0EAE7", fontFamily: FONT }}>
                {/* Card header */}
                <div
                  className="px-5 py-4 flex flex-wrap items-start gap-3"
                  style={{ borderBottom: isExpanded ? "1px solid #F0F4F2" : "none" }}
                >
                  <div style={{ flex: 1, minWidth: "180px" }}>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-mono font-bold text-sm" style={{ color: GREEN }}>{claim.ClaimReference}</span>
                      <span
                        className="inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-bold border"
                        style={{ background: statusCfg.bg, borderColor: statusCfg.border, color: statusCfg.color }}
                      >
                        {statusCfg.label}
                      </span>
                    </div>
                    <p className="text-sm font-semibold mb-0.5" style={{ color: TEXT }}>
                      {claim.ClaimantName}
                      <span style={{ color: "#888", fontWeight: 400 }}> — {claim.MerchantName}</span>
                    </p>
                    <p className="text-xs" style={{ color: "#888" }}>
                      {claim.ClaimType} · {claim.ClaimAmount.toLocaleString("ar-YE")} ريال
                      · {new Date(claim.createdAt).toLocaleDateString("ar-YE", { year: "numeric", month: "short", day: "numeric" })}
                    </p>
                  </div>
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : claim._id)}
                    className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold border"
                    style={{ color: GREEN, borderColor: "#A3CCBF", background: "#E8F4F0", cursor: "pointer" }}
                  >
                    {isExpanded ? <><ChevronUp className="h-3 w-3" /> طي</> : <><ChevronDown className="h-3 w-3" /> تفاصيل</>}
                  </button>
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="px-5 py-4 space-y-4">
                    <div>
                      <p className="text-xs font-bold mb-1" style={{ color: "#888" }}>تفاصيل المطالبة</p>
                      <p className="text-sm" style={{ color: TEXT, lineHeight: 1.7 }}>{claim.ClaimDetails}</p>
                    </div>
                    <div className="flex gap-6 flex-wrap">
                      <div>
                        <p className="text-xs font-bold mb-0.5" style={{ color: "#888" }}>هاتف المدعي</p>
                        <p className="text-sm font-mono" style={{ color: TEXT }}>{claim.ClaimantPhone}</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold mb-0.5" style={{ color: "#888" }}>الجهة المدعى عليها</p>
                        <p className="text-sm" style={{ color: TEXT }}>{claim.MerchantName}</p>
                      </div>
                      {claim.ResolvedAt && (
                        <div>
                          <p className="text-xs font-bold mb-0.5" style={{ color: "#888" }}>تاريخ الحل</p>
                          <p className="text-sm" style={{ color: TEXT }}>{new Date(claim.ResolvedAt).toLocaleDateString("ar-YE")}</p>
                        </div>
                      )}
                    </div>
                    {hasEvidence && (
                      <div>
                        <p className="text-xs font-bold mb-2" style={{ color: "#888" }}>الأدلة المرفقة</p>
                        <div className="flex items-center gap-3 flex-wrap">
                          {isImage && (
                            <img
                              src={claim.EvidenceBase64}
                              alt="دليل"
                              style={{ maxHeight: "80px", borderRadius: "8px", border: "1px solid #E0EAE7" }}
                            />
                          )}
                          <a
                            href={claim.EvidenceBase64}
                            download={claim.EvidenceFileName}
                            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border"
                            style={{ background: "#E8F4F0", color: GREEN, borderColor: "#A3CCBF", textDecoration: "none" }}
                          >
                            <FileText className="h-3.5 w-3.5" /> {claim.EvidenceFileName}
                          </a>
                        </div>
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-bold mb-1" style={{ color: "#888" }}>ملاحظات الإدارة</p>
                      <textarea
                        value={noteVal}
                        onChange={(e) => setNotes((p) => ({ ...p, [claim._id]: e.target.value }))}
                        placeholder="أضف ملاحظات داخلية أو رد للمستهلك…"
                        rows={3}
                        className="w-full rounded-xl px-4 py-3 text-sm resize-none"
                        style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, color: TEXT, outline: "none", direction: "rtl" }}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {CLAIM_STATUS_ACTIONS.map((a) => (
                        <button
                          key={a.key}
                          onClick={() => updateClaim.mutate({ id: claim._id, Status: a.key, AdminNotes: noteVal })}
                          disabled={updateClaim.isPending || claim.Status === a.key}
                          className="rounded-xl px-4 py-2 text-xs font-bold transition-all"
                          style={{
                            background:  a.bg,
                            color:       a.color,
                            border:      `1.5px solid ${a.bg}`,
                            opacity:     claim.Status === a.key ? 1 : 0.8,
                            cursor:      claim.Status === a.key || updateClaim.isPending ? "not-allowed" : "pointer",
                            fontFamily:  FONT,
                            fontWeight:  claim.Status === a.key ? 900 : 700,
                            boxShadow:   claim.Status === a.key ? "0 0 0 2px rgba(0,0,0,0.1)" : "none",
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

// ── MarketplaceAdminTab ────────────────────────────────────────────────────────
