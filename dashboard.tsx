import React, { useState, useMemo } from "react";
import { useLocation } from "wouter";
import {
  Search, LogOut, Users, Clock, Filter, CheckCircle2, AlertCircle,
  TrendingUp, Award, FileText, ChevronDown, ChevronUp, MessageSquare, GraduationCap, Plus, Trash2, Eye, EyeOff, Lightbulb, UserCheck, ShoppingBag, ToggleLeft, ToggleRight, BarChart2, ShieldCheck, KeyRound, X, Home,
} from "lucide-react";
import { NationalDashboardTab } from "./NationalDashboardTab";
import { RatingsDashboardTab } from "./RatingsDashboardTab";
import { ClaimsManagementTab } from "./ClaimsManagementTab";
import ComplaintsTab from "./ComplaintsTab";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useGetAdminOrganizations, getGetAdminOrganizationsQueryKey, Organization, useListComplaints, getListComplaintsQueryKey } from "@workspace/api-client-react";
import {
  apiFetch,
  clearTokens,
  getRefreshToken,
} from "@/lib/auth";
import { usePermissions } from "@/lib/usePermissions";
import type { PageId } from "@workspace/rbac";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { GREEN, GOLD, LIGHT_GOLD, BG, TEXT, FONT, LOGO_SRC, ORG_TYPE_AR, authedFetch } from "@/lib/dashboard-shared";
import { ScoreBadge, SignedBadge, PendingBadge, StatusBadge } from "@/components/admin-badges";
import { AccreditationsTab } from "./AccreditationsTab";
import type { AccreditationRequest } from "./AccreditationsTab";
import { CoursesTab } from "./CoursesTab";
import { ConsultingAdminTab } from "./ConsultingAdminTab";
import { MarketplaceAdminTab } from "./MarketplaceAdminTab";
import { UsersPermissionsTab } from "./UsersPermissionsTab";

type TabKey =
  | "national" | "registry" | "accreditations" | "claims" | "complaints"
  | "courses" | "consulting" | "marketplace" | "ratings" | "users";

/** Each admin tab is bound to an RBAC page; a tab is shown only if the signed-in
 *  user holds the `view` action for its page. */
const TAB_DEFS: { key: TabKey; label: string; page: PageId; icon: React.ReactNode }[] = [
  { key: "national",       label: "المؤشرات الوطنية",              page: "national-indicators",   icon: <BarChart2 className="h-4 w-4" /> },
  { key: "registry",       label: "سجل الجهات",                    page: "organizations-registry", icon: <Users className="h-4 w-4" /> },
  { key: "accreditations", label: "طلبات الاعتماد",                page: "accreditation-requests", icon: <Award className="h-4 w-4" /> },
  { key: "claims",         label: "إدارة المطالبات",               page: "claims-management",      icon: <MessageSquare className="h-4 w-4" /> },
  { key: "complaints",     label: "الشكاوى",                        page: "complaints-management",  icon: <FileText className="h-4 w-4" /> },
  { key: "courses",        label: "المحتوى التعليمي",              page: "awareness-content",      icon: <GraduationCap className="h-4 w-4" /> },
  { key: "consulting",     label: "الاستشارات",                     page: "consulting",             icon: <Lightbulb className="h-4 w-4" /> },
  { key: "marketplace",    label: "إدارة السوق",                     page: "marketplace",            icon: <ShoppingBag className="h-4 w-4" /> },
  { key: "ratings",        label: "لوحة التقييمات",                  page: "evaluations",            icon: <TrendingUp className="h-4 w-4" /> },
  { key: "users",          label: "إدارة المستخدمين والصلاحيات",   page: "user-management",        icon: <ShieldCheck className="h-4 w-4" /> },
];

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<TabKey>("national");

  const perms = usePermissions();
  const canRegistry       = perms.can("organizations-registry", "view");
  const canAccreditations = perms.can("accreditation-requests", "view");
  const canClaims         = perms.can("claims-management", "view");
  const canComplaints     = perms.can("complaints-management", "view");

  const [showPwModal, setShowPwModal] = useState(false);
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState("");
  const [showPwCurrent, setShowPwCurrent] = useState(false);
  const [showPwNext, setShowPwNext] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    if (pwForm.next !== pwForm.confirm) {
      setPwError("كلمة المرور الجديدة وتأكيدها غير متطابقتين.");
      return;
    }
    if (pwForm.next.length < 8) {
      setPwError("كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل.");
      return;
    }
    setPwLoading(true);
    try {
      const r = await apiFetch("/api/auth/me/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ CurrentPassword: pwForm.current, NewPassword: pwForm.next }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.message ?? "فشل تغيير كلمة المرور.");
      // Server revoked all prior sessions and issued a fresh pair — adopt it so
      // this device stays logged in while other sessions are ended.
      if (data.token && data.refreshToken) {
        localStorage.setItem("yd_access_token", data.token);
        localStorage.setItem("yd_refresh_token", data.refreshToken);
        localStorage.setItem("yd_admin_token", data.token);
      }
      toast({ title: "✅ تم تغيير كلمة المرور", description: "تم تحديث جلستك وإنهاء الجلسات الأخرى." });
      setShowPwModal(false);
      setPwForm({ current: "", next: "", confirm: "" });
    } catch (err: any) {
      setPwError(err.message ?? "حدث خطأ، يرجى المحاولة مجدداً.");
    } finally {
      setPwLoading(false);
    }
  };

  const { data, isLoading, error } = useGetAdminOrganizations({
    query: { queryKey: getGetAdminOrganizationsQueryKey(), enabled: canRegistry },
  });

  const { data: accData } = useQuery<{ requests: AccreditationRequest[] }>({
    queryKey: ["admin-accreditations", "Pending"],
    queryFn:  () => authedFetch("/api/admin/accreditations?status=Pending"),
    retry: false,
    enabled: canAccreditations,
  });
  const pendingAccCount = accData?.requests?.length ?? 0;

  const { data: pendingClaimsData } = useQuery<{ claims: any[] }>({
    queryKey: ["admin-claims", "Pending"],
    queryFn:  () => authedFetch("/api/admin/claims?status=Pending"),
    retry: false,
    enabled: canClaims,
  });
  const pendingClaimsCount = pendingClaimsData?.claims?.length ?? 0;

  const { data: complaintsData } = useListComplaints(undefined, {
    query: { queryKey: getListComplaintsQueryKey(undefined), retry: false, enabled: canComplaints },
  });
  const openComplaintsCount = useMemo(
    () => (complaintsData?.complaints ?? []).filter((c) => !["Resolved", "Rejected", "Closed"].includes(c.Status)).length,
    [complaintsData],
  );

  React.useEffect(() => {
    if (error && (error as any).status === 401) {
      // apiFetch already attempted refresh — session is truly expired
      clearTokens();
      setLocation("/login");
      toast({ title: "انتهت الجلسة", description: "يرجى تسجيل الدخول مجدداً.", variant: "destructive" });
    }
  }, [error, setLocation, toast]);

  const handleLogout = async () => {
    // YD-002: server-side token revocation before clearing local state
    const rt = getRefreshToken();
    if (rt) {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: rt }),
      }).catch(() => { /* fire-and-forget — proceed regardless */ });
    }
    clearTokens();
    setLocation("/login");
  };

  const filteredOrgs = useMemo(() => {
    if (!data?.organizations) return [];
    if (!searchQuery.trim()) return data.organizations;
    const q = searchQuery.toLowerCase();
    return data.organizations.filter(
      (o) => o.OrganizationName.toLowerCase().includes(q) ||
             (o.TradeName && o.TradeName.toLowerCase().includes(q))
    );
  }, [data?.organizations, searchQuery]);

  // Tabs the signed-in user is allowed to see, and the badge counts they carry.
  const permittedTabs = TAB_DEFS.filter((t) => perms.can(t.page, "view"));
  const permittedKeys = permittedTabs.map((t) => t.key).join(",");
  const tabBadges: Partial<Record<TabKey, number>> = {
    accreditations: pendingAccCount,
    claims: pendingClaimsCount,
    complaints: openComplaintsCount,
  };

  // Keep the active tab on something the user can actually access.
  React.useEffect(() => {
    if (perms.isLoading || permittedTabs.length === 0) return;
    if (!permittedTabs.some((t) => t.key === activeTab)) {
      setActiveTab(permittedTabs[0]!.key);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perms.isLoading, permittedKeys, activeTab]);

  // Session truly gone (refresh already attempted server-side) → back to login.
  React.useEffect(() => {
    if (perms.authFailed) {
      clearTokens();
      setLocation("/login");
      toast({ title: "انتهت الجلسة", description: "يرجى تسجيل الدخول مجدداً.", variant: "destructive" });
    }
  }, [perms.authFailed, setLocation, toast]);

  return (
    <div className="min-h-[100dvh] flex flex-col" style={{ background: BG, fontFamily: FONT, color: TEXT }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* ── Header ── */}
      <header className="sticky top-0 z-30 w-full shadow-md" style={{ background: GREEN }}>
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={LOGO_SRC}
              alt="يمن ضمان"
              className="h-10 w-auto object-contain flex-shrink-0 rounded-md shadow-sm"
              style={{ maxWidth: "120px" }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
            <div className="leading-tight">
              <div
                className="text-base font-extrabold tracking-wide"
                style={{ color: "#fff", fontFamily: FONT }}
                data-testid="text-header-title"
              >
                يمن ضمان
              </div>
              <div className="text-[10px] font-bold tracking-widest uppercase" style={{ color: LIGHT_GOLD }}>
                YEMEN DAMAN
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              title="العودة للرئيسية"
              className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors"
              style={{
                color: "rgba(255,255,255,0.8)",
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.15)",
                fontFamily: FONT,
                textDecoration: "none",
              }}
            >
              <Home className="h-4 w-4" />
              <span className="hidden sm:inline">الرئيسية</span>
            </a>
            <button
              onClick={() => { setShowPwModal(true); setPwError(""); setPwForm({ current: "", next: "", confirm: "" }); }}
              title="تغيير كلمة المرور"
              className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors"
              style={{
                color: "rgba(255,255,255,0.8)",
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.15)",
                fontFamily: FONT,
                cursor: "pointer",
              }}
            >
              <KeyRound className="h-4 w-4" />
              <span className="hidden sm:inline">كلمة المرور</span>
            </button>
            <button
              onClick={handleLogout}
              data-testid="button-logout"
              title="تسجيل الخروج"
              className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors"
              style={{
                color: "rgba(255,255,255,0.8)",
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.15)",
                fontFamily: FONT,
                cursor: "pointer",
              }}
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>

        <div
          className="h-[3px]"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${GOLD} 30%, ${LIGHT_GOLD} 50%, ${GOLD} 70%, transparent 100%)`,
          }}
        />
      </header>

      {/* ── Main ── */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-6 sm:px-6 lg:px-8 space-y-6">

        {/* Page Title */}
        <div>
          <h1 className="text-2xl font-extrabold" style={{ color: TEXT, fontFamily: FONT }}>لوحة الإدارة</h1>
          <p className="text-sm mt-0.5" style={{ color: "#666" }}>سجل الجهات المعتمدة ومتابعة حالة التفويض والاعتماد</p>
          <div className="mt-3 h-[2px] w-12 rounded-full" style={{ background: GOLD }} />
        </div>

        {/* ── Loading / no-access states ── */}
        {perms.isLoading && (
          <div className="rounded-2xl bg-white p-12 text-center flex flex-col items-center" style={{ border: "1px solid #E0EAE7" }}>
            <div
              className="mb-3 h-8 w-8 rounded-full border-2"
              style={{ borderColor: "#E0EAE7", borderTopColor: GREEN, animation: "spin 0.8s linear infinite" }}
            />
            <p className="text-sm font-bold" style={{ color: "#888", fontFamily: FONT }}>جارٍ تحميل الصلاحيات…</p>
          </div>
        )}
        {!perms.isLoading && permittedTabs.length === 0 && (
          <div className="rounded-2xl bg-white p-12 text-center flex flex-col items-center" style={{ border: "1px solid #E0EAE7" }}>
            <ShieldCheck className="h-10 w-10 mb-3" style={{ color: "#CCC" }} />
            <p className="text-sm font-bold" style={{ color: "#888", fontFamily: FONT }}>لا توجد صلاحيات مخصّصة لحسابك</p>
            <p className="text-xs mt-1" style={{ color: "#BBB", fontFamily: FONT }}>يرجى التواصل مع مدير النظام لمنحك الصلاحيات المناسبة.</p>
          </div>
        )}

        {/* ── Summary Cards ── */}
        {(canRegistry || canAccreditations) && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {canRegistry && (
          <div
            className="rounded-2xl p-5 shadow-sm"
            style={{ background: "#fff", border: "1px solid #E0EAE7" }}
            data-testid="card-total-entities"
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-sm font-bold" style={{ color: "#555", fontFamily: FONT }}>إجمالي الجهات</span>
              <div className="h-9 w-9 rounded-xl flex items-center justify-center" style={{ background: "#E8F4F0" }}>
                <Users className="h-4 w-4" style={{ color: GREEN }} />
              </div>
            </div>
            {isLoading
              ? <Skeleton className="h-10 w-16 rounded-lg" />
              : <div className="text-4xl font-extrabold tabular-nums" style={{ color: GREEN, fontFamily: FONT }} data-testid="text-total-count">
                  {data?.summary.total ?? 0}
                </div>
            }
          </div>
          )}

          {canRegistry && (
          <div
            className="rounded-2xl p-5 shadow-sm"
            style={{ background: "#fff", border: "1px solid #E0EAE7" }}
            data-testid="card-pending-auth"
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-sm font-bold" style={{ color: "#555", fontFamily: FONT }}>بانتظار التفويض</span>
              <div className="h-9 w-9 rounded-xl flex items-center justify-center" style={{ background: "#FDF5E4" }}>
                <Clock className="h-4 w-4" style={{ color: GOLD }} />
              </div>
            </div>
            {isLoading
              ? <Skeleton className="h-10 w-16 rounded-lg" />
              : <div className="text-4xl font-extrabold tabular-nums" style={{ color: GOLD, fontFamily: FONT }} data-testid="text-pending-count">
                  {data?.summary.pendingAuth ?? 0}
                </div>
            }
          </div>
          )}

          {canAccreditations && (
          <div
            className="rounded-2xl p-5 shadow-sm col-span-2 sm:col-span-1 cursor-pointer transition-transform hover:scale-[1.01]"
            style={{ background: "#fff", border: `1.5px solid ${pendingAccCount > 0 ? GOLD : "#E0EAE7"}` }}
            onClick={() => setActiveTab("accreditations")}
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-sm font-bold" style={{ color: "#555", fontFamily: FONT }}>طلبات اعتماد معلقة</span>
              <div className="h-9 w-9 rounded-xl flex items-center justify-center" style={{ background: pendingAccCount > 0 ? "#FDF5E4" : "#F5F5F5" }}>
                <Award className="h-4 w-4" style={{ color: pendingAccCount > 0 ? GOLD : "#CCC" }} />
              </div>
            </div>
            <div className="text-4xl font-extrabold tabular-nums" style={{ color: pendingAccCount > 0 ? GOLD : "#CCC", fontFamily: FONT }}>
              {pendingAccCount}
            </div>
          </div>
          )}
        </div>
        )}

        {/* ── Tabs ── */}
        {permittedTabs.length > 0 && (
        <div className="flex gap-1 p-1 rounded-2xl overflow-x-auto" style={{ background: "#EDF2F0" }}>
          {permittedTabs.map((tab) => {
            const badge = tabBadges[tab.key];
            return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-bold transition-all whitespace-nowrap"
              style={{
                background:  activeTab === tab.key ? "#fff" : "transparent",
                color:       activeTab === tab.key ? GREEN  : "#666",
                boxShadow:   activeTab === tab.key ? "0 2px 8px rgba(0,0,0,0.07)" : "none",
                fontFamily:  FONT,
                cursor: "pointer",
                border: "none",
              }}
              data-testid={`tab-${tab.key}`}
            >
              {tab.icon}
              {tab.label}
              {badge != null && badge > 0 && (
                <span
                  className="inline-flex items-center justify-center rounded-full text-[10px] font-black min-w-[18px] h-[18px] px-1"
                  style={{ background: GOLD, color: "white" }}
                >
                  {badge}
                </span>
              )}
            </button>
            );
          })}
        </div>
        )}

        {/* ── Registry Tab ── */}
        {/* ── National Dashboard Tab ── */}
        {activeTab === "national" && perms.can("national-indicators", "view") && <NationalDashboardTab />}

        {activeTab === "registry" && canRegistry && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold" style={{ color: TEXT, fontFamily: FONT }}>سجل الجهات</h2>
              <div
                className="rounded-lg px-3 py-1 text-xs font-bold tabular-nums"
                style={{ background: "#E8F4F0", color: GREEN, border: `1px solid #A3CCBF`, fontFamily: FONT }}
                data-testid="badge-registry-count"
              >
                {filteredOrgs.length} جهة
              </div>
            </div>

            <div className="relative">
              <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none" style={{ color: "#999" }} />
              <Input
                placeholder="ابحث بالاسم أو الاسم التجاري..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-12 rounded-xl text-sm ps-10"
                style={{ background: "#fff", border: "1.5px solid #E0EAE7", fontFamily: FONT, color: TEXT }}
                data-testid="input-search-entities"
              />
            </div>

            <div className="rounded-2xl overflow-hidden shadow-sm" style={{ border: "1px solid #E0EAE7" }}>
              <div
                className="hidden sm:grid sm:grid-cols-12 gap-4 px-5 py-3 text-xs font-bold tracking-wide"
                style={{ background: GREEN, color: "rgba(255,255,255,0.85)", fontFamily: FONT }}
              >
                <div className="col-span-6">تفاصيل الجهة</div>
                <div className="col-span-3 text-center">درجة الثقة</div>
                <div className="col-span-3 text-start">حالة التفويض</div>
              </div>

              {isLoading ? (
                <div className="bg-white p-5 space-y-4">
                  <Skeleton className="h-14 w-full rounded-xl" />
                  <Skeleton className="h-14 w-full rounded-xl" />
                  <Skeleton className="h-14 w-full rounded-xl" />
                </div>
              ) : filteredOrgs.length === 0 ? (
                <div className="bg-white p-12 text-center flex flex-col items-center" style={{ fontFamily: FONT }}>
                  <Filter className="h-10 w-10 mb-3" style={{ color: "#CCC" }} />
                  <p className="text-sm font-bold" style={{ color: "#888" }}>لم يتم العثور على جهات</p>
                  <p className="text-xs mt-1" style={{ color: "#BBB" }}>حاول تعديل معايير البحث</p>
                </div>
              ) : (
                <div className="bg-white divide-y" style={{ borderColor: "#F0F4F2" }}>
                  {filteredOrgs.map((org: Organization, index: number) => (
                    <div
                      key={org._id}
                      className="px-5 py-4 flex flex-col sm:grid sm:grid-cols-12 sm:items-center gap-3 transition-colors"
                      style={{ background: index % 2 === 0 ? "#fff" : BG }}
                      data-testid={`row-org-${org._id}`}
                    >
                      <div className="col-span-6 flex flex-col gap-1">
                        <span className="font-bold text-sm leading-tight line-clamp-1" style={{ color: TEXT, fontFamily: FONT }} data-testid={`text-org-name-${org._id}`}>
                          {org.OrganizationName}
                        </span>
                        {org.TradeName && org.TradeName !== org.OrganizationName && (
                          <span className="text-xs line-clamp-1" style={{ color: "#888", fontFamily: FONT }} data-testid={`text-trade-name-${org._id}`}>
                            {org.TradeName}
                          </span>
                        )}
                        <span className="text-[11px] font-semibold mt-0.5 inline-block px-2 py-0.5 rounded-md w-fit" style={{ background: "#E8F4F0", color: GREEN, fontFamily: FONT }}>
                          {ORG_TYPE_AR[org.OrganizationType ?? ""] ?? org.OrganizationType}
                        </span>
                      </div>

                      <div className="col-span-3 flex sm:justify-center items-center gap-2">
                        <span className="sm:hidden text-xs font-bold" style={{ color: "#888", fontFamily: FONT, minWidth: "80px" }}>درجة الثقة:</span>
                        <ScoreBadge score={org.TrustScore} />
                      </div>

                      <div className="col-span-3 flex sm:justify-start items-center gap-2">
                        <span className="sm:hidden text-xs font-bold" style={{ color: "#888", fontFamily: FONT, minWidth: "80px" }}>التفويض:</span>
                        {org.AuthorizationSigned ? <SignedBadge /> : <PendingBadge />}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Accreditations Tab ── */}
        {activeTab === "accreditations" && canAccreditations && <AccreditationsTab />}

        {/* ── Claims Management Tab ── */}
        {activeTab === "claims" && canClaims && <ClaimsManagementTab />}

        {/* ── Complaints Tab ── */}
        {activeTab === "complaints" && canComplaints && <ComplaintsTab />}

        {/* ── Courses Tab ── */}
        {activeTab === "courses" && perms.can("awareness-content", "view") && <CoursesTab />}

        {/* ── Consulting Tab ── */}
        {activeTab === "consulting" && perms.can("consulting", "view") && <ConsultingAdminTab />}

        {/* ── Marketplace Tab ── */}
        {activeTab === "marketplace" && perms.can("marketplace", "view") && <MarketplaceAdminTab />}

        {/* ── Ratings Dashboard Tab ── */}
        {activeTab === "ratings" && perms.can("evaluations", "view") && <RatingsDashboardTab />}

        {/* ── Users & Permissions Tab ── */}
        {activeTab === "users" && perms.can("user-management", "view") && <UsersPermissionsTab />}

      </main>

      <footer className="py-4 text-center text-xs" style={{ color: "#999", fontFamily: FONT }}>
        يمن ضمان © {new Date().getFullYear()} — جميع الحقوق محفوظة
      </footer>

      {/* ── Change Password Modal ── */}
      {showPwModal && (
        <div
          style={{
            position: "fixed", inset: 0, zIndex: 9999,
            background: "rgba(0,0,0,0.55)", backdropFilter: "blur(3px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: "16px",
          }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowPwModal(false); }}
        >
          <div
            dir="rtl"
            style={{
              background: "#fff", borderRadius: "18px", width: "100%", maxWidth: "420px",
              boxShadow: "0 24px 64px rgba(0,0,0,0.22)", overflow: "hidden",
              fontFamily: FONT,
            }}
          >
            {/* Modal header */}
            <div style={{ background: GREEN, padding: "18px 22px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <KeyRound style={{ color: "#fff", width: 20, height: 20 }} />
                <span style={{ color: "#fff", fontWeight: "800", fontSize: "16px" }}>تغيير كلمة المرور</span>
              </div>
              <button
                onClick={() => setShowPwModal(false)}
                style={{ background: "rgba(255,255,255,0.15)", border: "none", borderRadius: "8px", color: "#fff", cursor: "pointer", padding: "4px 8px", lineHeight: 1 }}
              >
                <X style={{ width: 18, height: 18 }} />
              </button>
            </div>

            {/* Modal body */}
            <form onSubmit={handleChangePassword} style={{ padding: "24px 22px", display: "flex", flexDirection: "column", gap: "16px" }}>

              {/* Current password */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "13px", fontWeight: "700", color: "#333" }}>كلمة المرور الحالية</label>
                <div style={{ position: "relative" }}>
                  <input
                    type={showPwCurrent ? "text" : "password"}
                    value={pwForm.current}
                    onChange={(e) => setPwForm(f => ({ ...f, current: e.target.value }))}
                    required
                    placeholder="أدخل كلمة المرور الحالية"
                    style={{
                      width: "100%", padding: "10px 14px", paddingLeft: "40px",
                      border: "1.5px solid #d1d5db", borderRadius: "10px",
                      fontSize: "14px", fontFamily: FONT, outline: "none",
                      boxSizing: "border-box", direction: "rtl",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwCurrent(v => !v)}
                    style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#888", padding: 0 }}
                  >
                    {showPwCurrent ? <EyeOff style={{ width: 17, height: 17 }} /> : <Eye style={{ width: 17, height: 17 }} />}
                  </button>
                </div>
              </div>

              {/* New password */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "13px", fontWeight: "700", color: "#333" }}>كلمة المرور الجديدة</label>
                <div style={{ position: "relative" }}>
                  <input
                    type={showPwNext ? "text" : "password"}
                    value={pwForm.next}
                    onChange={(e) => setPwForm(f => ({ ...f, next: e.target.value }))}
                    required
                    placeholder="8 أحرف على الأقل"
                    style={{
                      width: "100%", padding: "10px 14px", paddingLeft: "40px",
                      border: "1.5px solid #d1d5db", borderRadius: "10px",
                      fontSize: "14px", fontFamily: FONT, outline: "none",
                      boxSizing: "border-box", direction: "rtl",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwNext(v => !v)}
                    style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#888", padding: 0 }}
                  >
                    {showPwNext ? <EyeOff style={{ width: 17, height: 17 }} /> : <Eye style={{ width: 17, height: 17 }} />}
                  </button>
                </div>
              </div>

              {/* Confirm password */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "13px", fontWeight: "700", color: "#333" }}>تأكيد كلمة المرور الجديدة</label>
                <input
                  type="password"
                  value={pwForm.confirm}
                  onChange={(e) => setPwForm(f => ({ ...f, confirm: e.target.value }))}
                  required
                  placeholder="أعد كتابة كلمة المرور الجديدة"
                  style={{
                    width: "100%", padding: "10px 14px",
                    border: `1.5px solid ${pwForm.confirm && pwForm.confirm !== pwForm.next ? "#e74c3c" : "#d1d5db"}`,
                    borderRadius: "10px", fontSize: "14px", fontFamily: FONT,
                    outline: "none", boxSizing: "border-box", direction: "rtl",
                  }}
                />
              </div>

              {/* Error */}
              {pwError && (
                <div style={{ background: "#fff1f0", border: "1px solid #fca5a5", borderRadius: "8px", padding: "10px 14px", color: "#b91c1c", fontSize: "13px", fontWeight: "600" }}>
                  ⚠️ {pwError}
                </div>
              )}

              {/* Actions */}
              <div style={{ display: "flex", gap: "10px", marginTop: "4px" }}>
                <button
                  type="submit"
                  disabled={pwLoading}
                  style={{
                    flex: 1, background: pwLoading ? "#aaa" : GREEN, color: "#fff",
                    border: "none", borderRadius: "10px", padding: "12px",
                    fontSize: "15px", fontWeight: "800", fontFamily: FONT,
                    cursor: pwLoading ? "not-allowed" : "pointer",
                    transition: "background 0.2s",
                  }}
                >
                  {pwLoading ? "جاري الحفظ..." : "حفظ كلمة المرور"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPwModal(false)}
                  style={{
                    padding: "12px 18px", background: "#f3f4f6", color: "#555",
                    border: "1px solid #e5e7eb", borderRadius: "10px",
                    fontSize: "14px", fontWeight: "700", fontFamily: FONT, cursor: "pointer",
                  }}
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
