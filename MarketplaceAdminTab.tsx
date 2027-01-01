import React, { useState } from "react";
import { useLocation } from "wouter";
import {
  Search, LogOut, Users, Clock, Filter, CheckCircle2, AlertCircle,
  TrendingUp, Award, FileText, ChevronDown, ChevronUp, MessageSquare, GraduationCap, Plus, Trash2, Eye, EyeOff, Lightbulb, UserCheck, ShoppingBag, ToggleLeft, ToggleRight, BarChart2, KeyRound, X, Home,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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

export const MKT_CATEGORY_LABELS: Record<string, string> = {
  "marketing":          "التسويق والإعلان",
  "store-development":  "تطوير المتاجر",
  "legal":              "الخدمات القانونية",
  "payment-logistics":  "حلول الدفع والشحن",
};

export const MKT_CATEGORY_EMOJIS: Record<string, string> = {
  "marketing":          "📣",
  "store-development":  "🛒",
  "legal":              "⚖️",
  "payment-logistics":  "🚚",
};

export const MKT_REQ_STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  New:        { label: "جديد",          color: "#92400E", bg: "#FEF3C7" },
  Contacted:  { label: "تم التواصل",    color: "#1e40af", bg: "#DBEAFE" },
  InProgress: { label: "قيد التنفيذ",   color: "#065F46", bg: "#D1FAE5" },
  Completed:  { label: "مكتمل",         color: "#065F46", bg: "#D1FAE5" },
  Cancelled:  { label: "ملغى",          color: "#7F1D1D", bg: "#FEE2E2" },
};

export const MKT_REQ_STATUSES = [
  { value: "all",        label: "الكل" },
  { value: "New",        label: "جديد" },
  { value: "Contacted",  label: "تم التواصل" },
  { value: "InProgress", label: "قيد التنفيذ" },
  { value: "Completed",  label: "مكتمل" },
  { value: "Cancelled",  label: "ملغى" },
];

export const MKT_CATEGORIES = [
  { value: "marketing",          label: "التسويق والإعلان",  emoji: "📣" },
  { value: "store-development",  label: "تطوير المتاجر",     emoji: "🛒" },
  { value: "legal",              label: "الخدمات القانونية", emoji: "⚖️" },
  { value: "payment-logistics",  label: "حلول الدفع والشحن", emoji: "🚚" },
];

export interface ServiceListing {
  _id: string;
  OrganizationID: string;
  Title: string;
  Description: string;
  Category: string;
  ProviderName: string;
  IsVerified: boolean;
  StartingPrice: number;
  Currency: string;
  IsActive: boolean;
  Tags: string[];
  EffectiveActive: boolean;
  Organization: {
    _id: string;
    OrganizationName: string;
    TradeName: string;
    Status: string;
    IsAccredited: boolean;
    AccreditationType: string | null;
    TrustBadgeStatus: string;
  } | null;
  Eligibility: {
    eligible: boolean;
    code: string;
    message: string;
    badgeStatus: string;
  };
}

interface MarketplaceOrganizationOption {
  _id: string;
  OrganizationName: string;
  TradeName: string;
  Status: string;
  IsAccredited: boolean;
  AccreditationType: string | null;
  Eligibility: {
    eligible: boolean;
    code: string;
    message: string;
    badgeStatus: string;
  };
}

export interface ServiceRequest {
  _id: string;
  ServiceTitle: string;
  ProviderName: string;
  FullName: string;
  Contact: string;
  Note: string;
  Status: string;
  AdminNotes: string;
  createdAt: string;
}

export function MarketplaceAdminTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [view, setView] = useState<"listings" | "requests">("listings");
  const [reqStatusFilter, setReqStatusFilter] = useState("all");
  const [expandedReqId, setExpandedReqId] = useState<string | null>(null);
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [showAddForm, setShowAddForm] = useState(false);

  const [newListing, setNewListing] = useState({
    OrganizationID: "", Title: "", Description: "", Category: "marketing",
    StartingPrice: 0, Currency: "USD", Tags: "",
  });

  const { data: listingsData, isLoading: listingsLoading } = useQuery<{ listings: ServiceListing[] }>({
    queryKey: ["admin-marketplace-listings"],
    queryFn: () => authedFetch("/api/admin/marketplace/listings"),
  });

  const { data: organizationsData } = useQuery<{
    organizations: MarketplaceOrganizationOption[];
  }>({
    queryKey: ["admin-marketplace-organizations"],
    queryFn: () => authedFetch("/api/admin/marketplace/organizations"),
  });

  const { data: reqData, isLoading: reqLoading } = useQuery<{
    requests: ServiceRequest[];
    summary: { total: number; new: number };
  }>({
    queryKey: ["admin-marketplace-requests", reqStatusFilter],
    queryFn: () => authedFetch(`/api/admin/marketplace/requests?status=${reqStatusFilter}`),
  });

  const createMut = useMutation({
    mutationFn: (body: Partial<ServiceListing> & { Tags: string }) =>
      authedFetch("/api/admin/marketplace/listings", {
        method: "POST",
        body: JSON.stringify({ ...body, Tags: typeof body.Tags === "string" ? body.Tags.split(",").map((t: string) => t.trim()).filter(Boolean) : body.Tags }),
      }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-marketplace-listings"] }); setShowAddForm(false); toast({ title: "تم إضافة الخدمة" }); },
  });

  const publicationMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: { IsVerified: boolean; IsActive: boolean } }) =>
      authedFetch(`/api/admin/marketplace/listings/${id}/publication`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-marketplace-listings"] });
      toast({ title: "تم تحديث حالة النشر" });
    },
    onError: (error: any) => {
      toast({
        title: "تعذر النشر",
        description: error?.message ?? error?.eligibility?.message ?? "الجهة غير مؤهلة للنشر.",
        variant: "destructive",
      });
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => authedFetch(`/api/admin/marketplace/listings/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-marketplace-listings"] }); toast({ title: "تم الحذف" }); },
  });

  const patchReqMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: { Status: string; AdminNotes: string } }) =>
      authedFetch(`/api/admin/marketplace/requests/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-marketplace-requests"] }); toast({ title: "تم تحديث الطلب" }); },
  });

  const listings = listingsData?.listings ?? [];
  const organizations = organizationsData?.organizations ?? [];
  const selectedOrganization = organizations.find(
    (organization) => organization._id === newListing.OrganizationID,
  );
  const requests = reqData?.requests ?? [];
  const reqSummary = reqData?.summary;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-base font-extrabold" style={{ color: TEXT, fontFamily: FONT }}>إدارة السوق الرقمي</h2>
          <p className="text-xs mt-0.5" style={{ color: "#888", fontFamily: FONT }}>
            {listings.length} خدمة · {reqSummary?.new ?? 0} طلب جديد
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {view === "listings" && (
            <button
              onClick={() => setShowAddForm(v => !v)}
              className="rounded-xl px-3 py-1.5 text-xs font-bold flex items-center gap-1"
              style={{ background: GREEN, color: "#fff", border: "none", cursor: "pointer", fontFamily: FONT }}
            >
              <Plus className="h-3.5 w-3.5" /> إضافة خدمة
            </button>
          )}
        </div>
      </div>

      {/* View toggle */}
      <div className="flex gap-2">
        {([{ key: "listings", label: "🗂 قائمة الخدمات" }, { key: "requests", label: "📥 طلبات العملاء" }] as const).map(v => (
          <button key={v.key} onClick={() => setView(v.key)}
            className="rounded-xl px-4 py-2 text-xs font-bold transition-all"
            style={{ background: view === v.key ? GREEN : "#F0F4F2", color: view === v.key ? "#fff" : "#555", border: "none", cursor: "pointer", fontFamily: FONT }}>
            {v.label}
          </button>
        ))}
      </div>

      {/* ── LISTINGS VIEW ── */}
      {view === "listings" && (
        <div className="space-y-4">
          {/* Add form */}
          {showAddForm && (
            <div className="rounded-2xl p-5 space-y-3" style={{ background: "#F9FBFA", border: "1px solid #D1FAE5" }}>
              <h3 className="text-sm font-extrabold" style={{ color: TEXT, fontFamily: FONT }}>إضافة خدمة جديدة</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="marketplace-organization" className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>الجهة المرتبطة</label>
                  <select
                    id="marketplace-organization"
                    value={newListing.OrganizationID}
                    onChange={e => setNewListing(l => ({ ...l, OrganizationID: e.target.value }))}
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl", background: "#fff" }}
                  >
                    <option value="">اختر جهة مسجلة</option>
                    {organizations.map(organization => (
                      <option key={organization._id} value={organization._id}>
                        {organization.TradeName || organization.OrganizationName}
                        {organization.Eligibility.eligible ? " — مؤهلة للنشر" : " — غير مؤهلة"}
                      </option>
                    ))}
                  </select>
                  {selectedOrganization && !selectedOrganization.Eligibility.eligible && (
                    <p className="mt-1 text-[11px] font-semibold" style={{ color: "#B45309", fontFamily: FONT }}>
                      {selectedOrganization.Eligibility.message} يمكن حفظ مسودة، لكن لن يمكن نشرها.
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>العنوان</label>
                  <input
                    value={newListing.Title}
                    onChange={e => setNewListing(l => ({ ...l, Title: e.target.value }))}
                    placeholder="عنوان الخدمة"
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>الوصف</label>
                <textarea
                  value={newListing.Description}
                  onChange={e => setNewListing(l => ({ ...l, Description: e.target.value }))}
                  rows={2}
                  className="w-full rounded-xl px-3 py-2 text-sm resize-none"
                  style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>الفئة</label>
                  <select value={newListing.Category} onChange={e => setNewListing(l => ({ ...l, Category: e.target.value }))}
                    className="w-full rounded-xl px-2 py-2 text-sm" style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl", background: "#fff" }}>
                    {MKT_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>السعر ($)</label>
                  <input type="number" value={newListing.StartingPrice} onChange={e => setNewListing(l => ({ ...l, StartingPrice: Number(e.target.value) }))}
                    className="w-full rounded-xl px-3 py-2 text-sm" style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none" }} />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>الوسوم</label>
                  <input value={newListing.Tags} onChange={e => setNewListing(l => ({ ...l, Tags: e.target.value }))}
                    placeholder="وسم1, وسم2"
                    className="w-full rounded-xl px-3 py-2 text-sm" style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }} />
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => createMut.mutate(newListing as any)} disabled={createMut.isPending || !newListing.OrganizationID}
                  className="rounded-xl px-4 py-2 text-xs font-bold"
                  style={{ background: GREEN, color: "#fff", border: "none", cursor: "pointer", fontFamily: FONT }}>
                  {createMut.isPending ? "…" : "حفظ"}
                </button>
                <button onClick={() => setShowAddForm(false)}
                  className="rounded-xl px-4 py-2 text-xs font-bold"
                  style={{ background: "#F0F4F2", color: "#555", border: "none", cursor: "pointer", fontFamily: FONT }}>
                  إلغاء
                </button>
              </div>
            </div>
          )}

          {listingsLoading ? (
            <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full rounded-2xl" />)}</div>
          ) : listings.length === 0 ? (
            <div className="rounded-2xl p-12 text-center" style={{ background: "#fff", border: "1px dashed #D4E8E0" }}>
              <ShoppingBag className="h-10 w-10 mx-auto mb-3" style={{ color: "#CCC" }} />
              <p className="text-sm font-bold" style={{ color: "#888", fontFamily: FONT }}>لا توجد خدمات بعد — أضف خدمة واربطها بجهة مسجلة</p>
            </div>
          ) : (
            <div className="space-y-2">
              {listings.map(svc => (
                <div key={svc._id} className="rounded-2xl px-5 py-3 flex items-center gap-3 flex-wrap"
                  style={{ background: "#fff", border: `1px solid ${svc.EffectiveActive ? "#E0EAE7" : "#FEE2E2"}`, opacity: svc.EffectiveActive ? 1 : 0.78 }}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <span className="text-sm font-bold" style={{ color: TEXT, fontFamily: FONT }}>{svc.Title}</span>
                      {svc.IsVerified && (
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "#D1FAE5", color: GREEN, fontFamily: FONT }}>✅ تمت مراجعة المحتوى</span>
                      )}
                      {svc.IsActive && !svc.EffectiveActive && (
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "#FEF3C7", color: "#92400E", fontFamily: FONT }}>محجوب تلقائياً</span>
                      )}
                      {!svc.IsActive && (
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "#FEE2E2", color: "#B22222", fontFamily: FONT }}>موقوف</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs" style={{ color: "#888", fontFamily: FONT }}>
                        {MKT_CATEGORY_EMOJIS[svc.Category]} {MKT_CATEGORY_LABELS[svc.Category] ?? svc.Category}
                      </span>
                      <span className="text-xs" style={{ color: "#AAA" }}>·</span>
                      <span className="text-xs font-bold" style={{ color: GREEN, fontFamily: FONT }}>👤 {svc.ProviderName}</span>
                      <span className="text-xs" style={{ color: "#AAA" }}>·</span>
                      <span className="text-xs font-bold" style={{ color: TEXT, fontFamily: FONT }}>${svc.StartingPrice}</span>
                    </div>
                    {!svc.Eligibility.eligible && (
                      <p className="mt-1 text-[11px] font-semibold" style={{ color: "#B45309", fontFamily: FONT }}>
                        {svc.Eligibility.message}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      title={svc.IsVerified ? "إلغاء مراجعة المحتوى" : "تأكيد مراجعة المحتوى"}
                      onClick={() => publicationMut.mutate({
                        id: svc._id,
                        body: { IsVerified: !svc.IsVerified, IsActive: false },
                      })}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-bold"
                      style={{ background: svc.IsVerified ? "#D1FAE5" : "#F0F4F2", color: svc.IsVerified ? GREEN : "#888", border: "none", cursor: "pointer", fontFamily: FONT }}>
                      {svc.IsVerified ? "✅ مُراجع" : "مراجعة"}
                    </button>
                    <button
                      title={svc.IsActive ? "إيقاف" : svc.Eligibility.eligible ? "تفعيل" : svc.Eligibility.message}
                      disabled={!svc.IsActive && (!svc.IsVerified || !svc.Eligibility.eligible)}
                      onClick={() => publicationMut.mutate({
                        id: svc._id,
                        body: { IsVerified: svc.IsVerified, IsActive: !svc.IsActive },
                      })}
                      style={{ background: "none", border: "none", cursor: !svc.IsActive && (!svc.IsVerified || !svc.Eligibility.eligible) ? "not-allowed" : "pointer", padding: "4px" }}>
                      {svc.IsActive
                        ? <ToggleRight className="h-5 w-5" style={{ color: svc.EffectiveActive ? GREEN : "#B45309" }} />
                        : <ToggleLeft className="h-5 w-5" style={{ color: "#CCC" }} />}
                    </button>
                    <button
                      onClick={() => deleteMut.mutate(svc._id)}
                      title="حذف"
                      style={{ background: "none", border: "none", cursor: "pointer", padding: "4px" }}>
                      <Trash2 className="h-4 w-4 text-red-400 hover:text-red-600" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── REQUESTS VIEW ── */}
      {view === "requests" && (
        <div className="space-y-4">
          {/* Summary */}
          {reqSummary && (
            <div className="flex flex-wrap gap-3">
              {[
                { label: "إجمالي الطلبات", value: reqSummary.total, bg: "#E8F4F0", color: GREEN },
                { label: "طلبات جديدة",   value: reqSummary.new,   bg: "#FEF3C7", color: "#92400E" },
              ].map(s => (
                <div key={s.label} className="rounded-xl px-4 py-2 text-sm font-bold flex items-center gap-2"
                  style={{ background: s.bg, color: s.color, fontFamily: FONT }}>
                  <span className="text-xl font-extrabold">{s.value}</span>
                  <span className="text-xs font-semibold">{s.label}</span>
                </div>
              ))}
            </div>
          )}

          {/* Status filter */}
          <div className="flex flex-wrap gap-2">
            {MKT_REQ_STATUSES.map(opt => (
              <button key={opt.value} onClick={() => setReqStatusFilter(opt.value)}
                className="rounded-xl px-3 py-1.5 text-xs font-bold"
                style={{ background: reqStatusFilter === opt.value ? GREEN : "#F0F4F2", color: reqStatusFilter === opt.value ? "#fff" : "#555", border: "none", cursor: "pointer", fontFamily: FONT }}>
                {opt.label}
              </button>
            ))}
          </div>

          {reqLoading ? (
            <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full rounded-2xl" />)}</div>
          ) : requests.length === 0 ? (
            <div className="rounded-2xl p-12 text-center" style={{ background: "#fff", border: "1px dashed #D4E8E0" }}>
              <ShoppingBag className="h-10 w-10 mx-auto mb-3" style={{ color: "#CCC" }} />
              <p className="text-sm font-bold" style={{ color: "#888", fontFamily: FONT }}>لا توجد طلبات</p>
            </div>
          ) : (
            <div className="space-y-2">
              {requests.map(req => {
                const s = MKT_REQ_STATUS_META[req.Status] ?? MKT_REQ_STATUS_META["New"];
                const isExpanded = expandedReqId === req._id;
                const noteVal = noteInputs[req._id] ?? req.AdminNotes ?? "";
                return (
                  <div key={req._id} className="rounded-2xl overflow-hidden" style={{ background: "#fff", border: "1px solid #E0EAE7" }}>
                    <div className="flex items-center justify-between gap-3 px-5 py-4 cursor-pointer"
                      onClick={() => setExpandedReqId(isExpanded ? null : req._id)}>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-0.5">
                          <span className="text-sm font-bold" style={{ color: TEXT, fontFamily: FONT }}>{req.FullName}</span>
                          <span className="text-xs" style={{ color: "#999" }}>·</span>
                          <span className="text-xs" style={{ color: "#777", fontFamily: FONT }}>{req.Contact}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold" style={{ color: GREEN, fontFamily: FONT }}>{req.ServiceTitle}</span>
                          <span className="text-xs" style={{ color: "#AAA" }}>·</span>
                          <span className="text-xs" style={{ color: "#AAA", fontFamily: FONT }}>{new Date(req.createdAt).toLocaleDateString("ar-YE")}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: s.bg, color: s.color, fontFamily: FONT }}>{s.label}</span>
                        {isExpanded ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-5 pb-5 space-y-3 border-t" style={{ borderColor: "#F0F4F2" }}>
                        {req.Note && (
                          <div className="mt-3 p-3 rounded-xl text-sm" style={{ background: "#F9FBFA", fontFamily: FONT, color: TEXT, lineHeight: 1.7 }}>
                            <span className="font-bold text-xs" style={{ color: "#888" }}>ملاحظة: </span>{req.Note}
                          </div>
                        )}
                        <div>
                          <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>ملاحظات الأدمن</label>
                          <textarea value={noteVal} onChange={e => setNoteInputs(p => ({ ...p, [req._id]: e.target.value }))}
                            rows={2} className="w-full rounded-xl px-3 py-2 text-sm resize-none"
                            style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
                            placeholder="ملاحظات داخلية…" />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {["Contacted", "InProgress", "Completed", "Cancelled"].map(st => {
                            const meta = MKT_REQ_STATUS_META[st];
                            return (
                              <button key={st}
                                onClick={() => patchReqMut.mutate({ id: req._id, body: { Status: st, AdminNotes: noteVal } })}
                                disabled={req.Status === st || patchReqMut.isPending}
                                className="rounded-xl px-3 py-1.5 text-xs font-bold"
                                style={{ background: meta.bg, color: meta.color, border: "none", cursor: req.Status === st ? "not-allowed" : "pointer", fontFamily: FONT, fontWeight: req.Status === st ? 900 : 700 }}>
                                {meta.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── ConsultingAdminTab ─────────────────────────────────────────────────────────
