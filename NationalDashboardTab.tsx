import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, AreaChart, Area,
} from "recharts";
import {
  TrendingUp, Building2, ShieldCheck, FileWarning, BookOpen,
  ShoppingBag, Lightbulb, Award, AlertTriangle, CheckCircle2,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const GREEN = "#0D5C46";
const GOLD  = "#C89D3D";
const FONT  = "'Cairo', sans-serif";

function getToken() { return localStorage.getItem("yd_admin_token") ?? ""; }
function authedFetch(url: string) {
  return fetch(url, { headers: { Authorization: `Bearer ${getToken()}` } }).then(async (r) => {
    const d = await r.json();
    if (!r.ok) throw d;
    return d;
  });
}

// ── Arabic month labels ────────────────────────────────────────────────────────
const AR_MONTHS: Record<string, string> = {
  "01": "يناير", "02": "فبراير", "03": "مارس", "04": "أبريل",
  "05": "مايو",  "06": "يونيو",  "07": "يوليو", "08": "أغسطس",
  "09": "سبتمبر","10": "أكتوبر","11": "نوفمبر","12": "ديسمبر",
};
function arMonth(m: string) {
  const [year, mon] = m.split("-");
  return `${AR_MONTHS[mon] ?? mon} ${year.slice(2)}`;
}

// ── Date range filter ─────────────────────────────────────────────────────────
type Period = "week" | "month" | "all";
const PERIOD_LABELS: Record<Period, string> = {
  week:  "آخر أسبوع",
  month: "آخر شهر",
  all:   "منذ البداية",
};

interface TrendRow {
  month: string;
  orgs: number;
  claims: number;
  resolvedClaims: number;
  consulting: number;
  marketplace: number;
}

interface NationalData {
  generatedAt: string;
  kpis: {
    totalOrgs: number;
    accreditedOrgs: number;
    nationalTrustIndex: number;
    totalClaims: number;
    pendingClaims: number;
    resolvedClaims: number;
    totalConsultingReqs: number;
    pendingConsultingReqs: number;
    totalMarketplaceReqs: number;
    pendingMarketplaceReqs: number;
    totalListings: number;
    verifiedListings: number;
    publishedCourses: number;
    pendingAccreditations: number;
  };
  trends: TrendRow[];
}

// ── KPI Card ──────────────────────────────────────────────────────────────────
function KpiCard({
  icon, label, value, sub, accent = GREEN, trend,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
  trend?: { label: string; good: boolean };
}) {
  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 16,
        border: "1px solid #E8E0D0",
        padding: "20px 22px",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        boxShadow: "0 2px 12px rgba(13,92,70,0.06)",
        fontFamily: FONT,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div
          style={{
            width: 42, height: 42, borderRadius: 12,
            background: `${accent}18`,
            display: "flex", alignItems: "center", justifyContent: "center",
            color: accent,
          }}
        >
          {icon}
        </div>
        {trend && (
          <span
            style={{
              fontSize: 11, fontWeight: 700, borderRadius: 20, padding: "3px 10px",
              background: trend.good ? "#EDFAF3" : "#FFF1F0",
              color: trend.good ? "#1A7A4A" : "#B53E3E",
            }}
          >
            {trend.label}
          </span>
        )}
      </div>
      <div>
        <div style={{ fontSize: 28, fontWeight: 900, color: accent, lineHeight: 1.1 }}>{value}</div>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#333", marginTop: 4 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: "#888", marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );
}

// ── Section Title ──────────────────────────────────────────────────────────────
function SectionTitle({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
      {icon && <span style={{ color: GREEN }}>{icon}</span>}
      <h3 style={{ fontFamily: FONT, fontWeight: 800, fontSize: 16, color: GREEN, margin: 0 }}>{children}</h3>
      <div style={{ flex: 1, height: 1, background: "#E8E0D0" }} />
    </div>
  );
}

// ── Custom Tooltip ─────────────────────────────────────────────────────────────
function ArabicTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#fff", border: "1px solid #E8E0D0", borderRadius: 10,
      padding: "10px 14px", fontFamily: FONT, direction: "rtl", boxShadow: "0 4px 16px rgba(0,0,0,0.1)",
    }}>
      <div style={{ fontWeight: 700, color: GREEN, marginBottom: 6, fontSize: 13 }}>{arMonth(label)}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ fontSize: 12, color: p.color, display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: p.color, display: "inline-block" }} />
          {p.name}: <strong>{p.value}</strong>
        </div>
      ))}
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export function NationalDashboardTab() {
  const [period, setPeriod] = useState<Period>("all");

  const { data, isLoading } = useQuery<NationalData>({
    queryKey: ["national-dashboard"],
    queryFn: () => authedFetch("/api/admin/national-dashboard"),
    refetchInterval: 60_000,
    retry: false,
  });

  // Filter trend data by selected period
  const filteredTrends = useMemo(() => {
    if (!data?.trends) return [];
    const now = new Date();
    if (period === "week") {
      const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
      const cutStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, "0")}`;
      return data.trends.filter((t) => t.month >= cutStr).slice(-3);
    }
    if (period === "month") {
      const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const cutStr = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
      return data.trends.filter((t) => t.month >= cutStr);
    }
    return data.trends;
  }, [data, period]);

  const kpis = data?.kpis;

  // Trust index color
  const trustColor =
    (kpis?.nationalTrustIndex ?? 0) >= 75 ? "#1A7A4A" :
    (kpis?.nationalTrustIndex ?? 0) >= 50 ? GOLD : "#B53E3E";

  return (
    <div style={{ fontFamily: FONT, direction: "rtl", padding: "0 0 40px" }}>

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div style={{
        background: `linear-gradient(135deg, ${GREEN} 0%, #0a4535 100%)`,
        borderRadius: 20, padding: "28px 32px", marginBottom: 28,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexWrap: "wrap", gap: 16,
      }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <TrendingUp size={22} color={GOLD} />
            <span style={{ color: GOLD, fontWeight: 900, fontSize: 18 }}>لوحة المؤشرات الوطنية</span>
          </div>
          <div style={{ color: "rgba(255,255,255,0.75)", fontSize: 13 }}>
            نبض الاقتصاد الرقمي اليمني — يتم التحديث تلقائياً كل دقيقة
          </div>
          {data && (
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 11, marginTop: 4 }}>
              آخر تحديث: {new Date(data.generatedAt).toLocaleTimeString("ar-YE")}
            </div>
          )}
        </div>
        {/* Period filter */}
        <div style={{
          display: "flex", gap: 6, background: "rgba(255,255,255,0.1)",
          borderRadius: 12, padding: 4,
        }}>
          {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              style={{
                padding: "7px 14px", borderRadius: 9, border: "none", cursor: "pointer",
                fontFamily: FONT, fontWeight: 700, fontSize: 12, transition: "all 0.2s",
                background: period === p ? "#fff" : "transparent",
                color: period === p ? GREEN : "rgba(255,255,255,0.8)",
                boxShadow: period === p ? "0 2px 8px rgba(0,0,0,0.15)" : "none",
              }}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
      </div>

      {/* ── KPI Grid ─────────────────────────────────────────────────────────── */}
      {isLoading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 14, marginBottom: 32 }}>
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 14, marginBottom: 32 }}>
          <KpiCard
            icon={<Building2 size={20} />}
            label="إجمالي المتاجر المعتمدة"
            value={kpis?.accreditedOrgs ?? 0}
            sub={`من أصل ${kpis?.totalOrgs ?? 0} جهة مسجّلة`}
            accent={GREEN}
            trend={kpis?.pendingAccreditations ? { label: `${kpis.pendingAccreditations} طلب معلّق`, good: false } : undefined}
          />
          <KpiCard
            icon={<ShieldCheck size={20} />}
            label="مؤشر الثقة الوطني العام"
            value={`${kpis?.nationalTrustIndex ?? 0}%`}
            sub="متوسط درجات الثقة الرقمية"
            accent={trustColor}
            trend={
              (kpis?.nationalTrustIndex ?? 0) >= 75 ? { label: "✅ ممتاز", good: true } :
              (kpis?.nationalTrustIndex ?? 0) >= 50 ? { label: "⚠️ متوسط", good: false } :
              { label: "🔴 منخفض", good: false }
            }
          />
          <KpiCard
            icon={<FileWarning size={20} />}
            label="المطالبات والنزاعات"
            value={kpis?.totalClaims ?? 0}
            sub={`${kpis?.pendingClaims ?? 0} قيد الحل · ${kpis?.resolvedClaims ?? 0} محلولة`}
            accent="#C05621"
            trend={
              (kpis?.pendingClaims ?? 0) === 0 ? { label: "لا يوجد معلّق", good: true } :
              { label: `${kpis?.pendingClaims} معلّق`, good: false }
            }
          />
          <KpiCard
            icon={<BookOpen size={20} />}
            label="نشاط الأكاديمية"
            value={kpis?.publishedCourses ?? 0}
            sub="دورة منشورة في الأكاديمية"
            accent="#6B46C1"
          />
          <KpiCard
            icon={<ShoppingBag size={20} />}
            label="طلبات السوق الرقمي"
            value={kpis?.totalMarketplaceReqs ?? 0}
            sub={`${kpis?.pendingMarketplaceReqs ?? 0} معلّق · ${kpis?.verifiedListings ?? 0} خدمة معتمدة`}
            accent={GOLD}
            trend={kpis?.pendingMarketplaceReqs ? { label: `${kpis.pendingMarketplaceReqs} طلب جديد`, good: false } : { label: "لا يوجد معلّق", good: true }}
          />
          <KpiCard
            icon={<Lightbulb size={20} />}
            label="الاستشارات الرقمية"
            value={kpis?.totalConsultingReqs ?? 0}
            sub={`${kpis?.pendingConsultingReqs ?? 0} قيد المراجعة`}
            accent="#0369A1"
            trend={kpis?.pendingConsultingReqs ? { label: `${kpis.pendingConsultingReqs} جديدة`, good: false } : { label: "محدّثة", good: true }}
          />
        </div>
      )}

      {/* ── Charts Row 1: Org growth + Claims trend ───────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
        {/* Org registrations */}
        <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #E8E0D0", padding: "20px 20px 12px", boxShadow: "0 2px 10px rgba(13,92,70,0.05)" }}>
          <SectionTitle icon={<Building2 size={16} />}>نمو تسجيل الجهات شهرياً</SectionTitle>
          {isLoading ? <Skeleton className="h-48 w-full rounded-xl" /> : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={filteredTrends} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0EBE0" />
                <XAxis dataKey="month" tick={{ fontFamily: FONT, fontSize: 10 }} tickFormatter={arMonth} />
                <YAxis tick={{ fontFamily: FONT, fontSize: 10 }} allowDecimals={false} />
                <Tooltip content={<ArabicTooltip />} />
                <Bar dataKey="orgs" name="جهة جديدة" fill={GREEN} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Claims trend */}
        <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #E8E0D0", padding: "20px 20px 12px", boxShadow: "0 2px 10px rgba(13,92,70,0.05)" }}>
          <SectionTitle icon={<FileWarning size={16} />}>حركة المطالبات والنزاعات</SectionTitle>
          {isLoading ? <Skeleton className="h-48 w-full rounded-xl" /> : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={filteredTrends} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0EBE0" />
                <XAxis dataKey="month" tick={{ fontFamily: FONT, fontSize: 10 }} tickFormatter={arMonth} />
                <YAxis tick={{ fontFamily: FONT, fontSize: 10 }} allowDecimals={false} />
                <Tooltip content={<ArabicTooltip />} />
                <Legend wrapperStyle={{ fontFamily: FONT, fontSize: 11, direction: "rtl" }} />
                <Line type="monotone" dataKey="claims" name="إجمالي المطالبات" stroke="#C05621" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="resolvedClaims" name="محلولة" stroke={GREEN} strokeWidth={2} dot={{ r: 3 }} strokeDasharray="5 3" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* ── Charts Row 2: Marketplace + Consulting combined area ──────────── */}
      <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #E8E0D0", padding: "20px 20px 12px", boxShadow: "0 2px 10px rgba(13,92,70,0.05)", marginBottom: 24 }}>
        <SectionTitle icon={<TrendingUp size={16} />}>نشاط الخدمات التجارية (السوق + الاستشارات)</SectionTitle>
        {isLoading ? <Skeleton className="h-56 w-full rounded-xl" /> : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={filteredTrends} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradMarket" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={GOLD} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={GOLD} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradConsult" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0369A1" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#0369A1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F0EBE0" />
              <XAxis dataKey="month" tick={{ fontFamily: FONT, fontSize: 10 }} tickFormatter={arMonth} />
              <YAxis tick={{ fontFamily: FONT, fontSize: 10 }} allowDecimals={false} />
              <Tooltip content={<ArabicTooltip />} />
              <Legend wrapperStyle={{ fontFamily: FONT, fontSize: 11, direction: "rtl" }} />
              <Area type="monotone" dataKey="marketplace" name="طلبات السوق" stroke={GOLD} fill="url(#gradMarket)" strokeWidth={2} dot={{ r: 3 }} />
              <Area type="monotone" dataKey="consulting" name="طلبات الاستشارات" stroke="#0369A1" fill="url(#gradConsult)" strokeWidth={2} dot={{ r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── Summary stats row ──────────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
        {[
          { label: "خدمات نشطة في السوق",    value: kpis?.totalListings ?? 0,       icon: <ShoppingBag size={15} />, color: GOLD },
          { label: "خدمات معتمدة ✅",          value: kpis?.verifiedListings ?? 0,    icon: <CheckCircle2 size={15} />, color: GREEN },
          { label: "طلبات اعتماد معلّقة",      value: kpis?.pendingAccreditations ?? 0, icon: <Award size={15} />, color: "#C05621" },
          { label: "مطالبات قيد الحل",         value: kpis?.pendingClaims ?? 0,       icon: <AlertTriangle size={15} />, color: "#C05621" },
          { label: "استشارات قيد المراجعة",   value: kpis?.pendingConsultingReqs ?? 0, icon: <Lightbulb size={15} />, color: "#0369A1" },
          { label: "دورات أكاديمية منشورة",   value: kpis?.publishedCourses ?? 0,    icon: <BookOpen size={15} />, color: "#6B46C1" },
        ].map((s) => (
          <div
            key={s.label}
            style={{
              background: "#fff", borderRadius: 12, border: "1px solid #E8E0D0",
              padding: "14px 16px", display: "flex", alignItems: "center", gap: 12,
              fontFamily: FONT, boxShadow: "0 1px 6px rgba(0,0,0,0.04)",
            }}
          >
            {isLoading
              ? <Skeleton className="h-10 w-full rounded-lg" />
              : (
                <>
                  <div style={{ color: s.color, flexShrink: 0 }}>{s.icon}</div>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 900, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: 11, color: "#666", fontWeight: 600 }}>{s.label}</div>
                  </div>
                </>
              )
            }
          </div>
        ))}
      </div>
    </div>
  );
}
