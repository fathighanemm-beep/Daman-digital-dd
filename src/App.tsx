import { useState, useEffect, useRef } from "react";
import { Switch, Route, Router as WouterRouter, Link, useLocation } from "wouter";
import RegisterPage from "./pages/register";
import DirectoryPage from "./pages/DirectoryPage";
import TrustIndexPage from "./pages/TrustIndexPage";
import EnterpriseServicesPage from "./pages/EnterpriseServicesPage";
import LegalServicesPage from "./pages/LegalServicesPage";
import ProfessionalServicesPage from "./pages/ProfessionalServicesPage";
import ConsultingPage from "./pages/consulting";
import MarketplacePage from "./pages/marketplace";
import PoliciesPage from "./pages/PoliciesPage";
import EcosystemPage from "./pages/EcosystemPage";
import {
  ConsumerUnionPage,
  PlatformUnionPage,
  LogisticsUnionPage,
  DeliveryUnionPage,
  ServicesUnionPage,
  DisputeCenterPage,
} from "./pages/EcosystemEntities";
import SearchVerifyPage from "./pages/SearchVerifyPage";
import EvaluationPage from "./pages/EvaluationPage";
import AccreditationPage from "./pages/AccreditationPage";
import SelfAssessmentPage from "./pages/SelfAssessmentPage";
import AccountPage from "./pages/AccountPage";
import MembershipPage from "./pages/MembershipPage";
import CharterPage from "./pages/CharterPage";
import AboutPage from "./pages/AboutPage";
import UserPoliciesPage from "./pages/UserPoliciesPage";
import FaqPage from "./pages/FaqPage";
import ContactPage from "./pages/ContactPage";
import "./index.css";
import { DigitalAssistant, NationalBar, TrustBadge, Reveal } from "@workspace/design-system/components";
import {
  Home, Search, ShieldCheck, BarChart3, Award, Building2, BookOpen, Store,
  Landmark, Scale, Handshake, GraduationCap, Users, Phone, FileText, Lightbulb,
  ScrollText, HelpCircle, Settings2, ChevronDown, UserPlus, User, Menu, X,
  Star, AlertTriangle, ClipboardList, SearchCheck, BadgeCheck, Mail,
  MessageCircle, Twitter, Facebook, Truck, Package, Gavel, ClipboardCheck,
  Briefcase, Info, Medal, ArrowLeft, LayoutGrid, CheckCircle2, Sparkles, MapPin,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { GREEN, DARK_GREEN, GOLD, LIGHT_GOLD, BG, TEXT, FONT } from "@/lib/constants";
import type { Org } from "@/types";
import { useDismiss } from "@/hooks/useDismiss";
import { UserAccountDropdown, DesktopNav, BackNav, MobileBottomNav, MobileMenuBtn, MobileMenuDrawer } from "@/components/nav/Navigation";
import { SectionHeading } from "@/components/home/SectionHeading";
import { OrgCard } from "@/components/home/OrgCard";
import { SearchBar } from "@/components/home/SearchBar";
import { MegaFooter } from "@/components/footer/MegaFooter";

// TrustBadge (and its trust color/label logic) now comes from the shared
// design-system: import { TrustBadge } from "@workspace/design-system/components".


function HomePage() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleQueryChange(v: string) {
    setQuery(v);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedQuery(v), 400);
  }

  useEffect(() => {
    setLoading(true);
    setError(false);
    const url = new URL("/api/public/directory", window.location.origin);
    if (debouncedQuery) url.searchParams.set("q", debouncedQuery);
    fetch(url.toString())
      .then(r => {
        if (!r.ok) throw new Error("fetch failed");
        return r.json();
      })
      .then(data => {
        setOrgs(data.organizations ?? []);
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  }, [debouncedQuery]);

  return (
    <div
      dir="rtl"
      style={{
        fontFamily: FONT,
        background: BG,
        color: TEXT,
        minHeight: "100vh",
        overflowX: "hidden",
      }}
    >
      {/* ── NAVBAR ─────────────────────────────────────────── */}
      <nav
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: "rgba(253,252,248,0.9)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          borderBottom: `1px solid ${GREEN}1A`,
          boxShadow: "0 2px 20px rgba(13,92,70,0.07)",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            height: "3px",
            background: `linear-gradient(90deg, ${GREEN} 0%, ${GOLD} 50%, ${GREEN} 100%)`,
          }}
        />
        <div
          className="yd-navbar-inner"
          style={{
            maxWidth: "1360px",
            margin: "0 auto",
            padding: "0 clamp(18px, 3vw, 38px)",
            height: "96px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "18px",
          }}
        >
          {/* Logo + name */}
          <Link
            href="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              textDecoration: "none",
              flexShrink: 0,
            }}
          >
            <img
              src="/logo.png"
              alt="يمن ضمان"
              className="yd-navbar-logo-img"
              style={{
                width: "58px",
                height: "58px",
                objectFit: "contain",
                filter: "drop-shadow(0 4px 10px rgba(13,92,70,0.20))",
              }}
              onError={e => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <span style={{ display: "flex", flexDirection: "column", lineHeight: 1.18 }}>
              <span
                className="yd-navbar-wordmark"
                style={{
                  fontWeight: 800,
                  fontSize: "25px",
                  color: GREEN,
                  letterSpacing: "-0.4px",
                }}
              >
                يمن ضمان
              </span>
              <span
                className="yd-logo-tagline"
                style={{
                  fontWeight: 700,
                  fontSize: "12.5px",
                  color: GREEN,
                  letterSpacing: "0.1px",
                }}
              >
                المنصة الوطنية للثقة الرقمية
              </span>
            </span>
          </Link>

          {/* Desktop nav links */}
          <DesktopNav />
          {/* Account / Membership dropdown + Register — desktop only */}
          <div
            className="desktop-nav"
            style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}
          >
            <UserAccountDropdown />
            <a
              href="/register"
              className="yd-btn yd-btn-primary yd-btn-md"
              style={{ fontFamily: FONT }}
            >
              <UserPlus size={17} strokeWidth={2.2} />
              حساب جديد
            </a>
          </div>
          {/* Mobile hamburger */}
          <MobileMenuBtn onClick={() => setMobileMenuOpen(true)} />
        </div>
      </nav>
      <MobileMenuDrawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      {/* ── HERO ──────────────────────────────────────────── */}
      <section
        style={{
          background: `linear-gradient(160deg, #0f6b51 0%, ${GREEN} 30%, ${DARK_GREEN} 70%, #062a20 100%)`,
          padding: "clamp(56px, 7vw, 96px) 24px clamp(60px, 7vw, 100px)",
          textAlign: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* ambient gold glow */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "radial-gradient(circle at 16% 84%, rgba(200,157,61,0.18) 0%, transparent 46%), radial-gradient(circle at 84% 12%, rgba(232,201,111,0.12) 0%, transparent 44%)",
            pointerEvents: "none",
          }}
        />
        {/* subtle dotted grid */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "34px 34px",
            maskImage:
              "radial-gradient(ellipse at center, #000 28%, transparent 72%)",
            WebkitMaskImage:
              "radial-gradient(ellipse at center, #000 28%, transparent 72%)",
          }}
        />
        {/* premium top sheen + edge vignette for depth */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "radial-gradient(120% 78% at 50% -12%, rgba(232,201,111,0.12) 0%, transparent 52%), linear-gradient(0deg, rgba(0,0,0,0.24) 0%, transparent 32%)",
          }}
        />

        <div style={{ position: "relative", zIndex: 1, maxWidth: "920px", margin: "0 auto" }}>
          <Reveal>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                background: "rgba(232,201,111,0.12)",
                border: "1px solid rgba(232,201,111,0.34)",
                color: LIGHT_GOLD,
                fontSize: "13px",
                fontWeight: 800,
                fontFamily: FONT,
                padding: "7px 16px",
                borderRadius: "999px",
                marginBottom: "26px",
                letterSpacing: "0.2px",
              }}
            >
              <ShieldCheck size={15} strokeWidth={2.2} />
              <span>المنصة الوطنية للثقة الرقمية · الجمهورية اليمنية</span>
            </span>
          </Reveal>

          <Reveal delay={70}>
            <div
              style={{
                position: "relative",
                width: "224px",
                height: "224px",
                margin: "0 auto 28px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {/* soft focal glow */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: "-22px",
                  borderRadius: "50%",
                  background:
                    "radial-gradient(circle, rgba(232,201,111,0.30) 0%, transparent 68%)",
                  filter: "blur(10px)",
                }}
              />
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "50%",
                  border: "1px solid rgba(232,201,111,0.38)",
                  boxShadow: "inset 0 0 52px rgba(232,201,111,0.18)",
                }}
              />
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: "20px",
                  borderRadius: "50%",
                  border: "1px solid rgba(232,201,111,0.20)",
                }}
              />
              <img
                src="/logo.png"
                alt="يمن ضمان"
                style={{
                  width: "156px",
                  height: "156px",
                  objectFit: "contain",
                  position: "relative",
                  filter: "drop-shadow(0 12px 38px rgba(0,0,0,0.42)) brightness(1.08)",
                }}
                onError={e => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            </div>
          </Reveal>

          <Reveal delay={120}>
            <h1
              style={{
                fontSize: "clamp(58px, 9.5vw, 108px)",
                fontWeight: 900,
                color: LIGHT_GOLD,
                lineHeight: 1.02,
                margin: "0 0 18px",
                textShadow: "0 6px 36px rgba(0,0,0,0.38)",
                letterSpacing: "-2px",
              }}
            >
              يمن ضمان
            </h1>
          </Reveal>

          <Reveal delay={155}>
            <div
              aria-hidden="true"
              style={{
                width: "110px",
                height: "5px",
                borderRadius: "999px",
                background: `linear-gradient(90deg, transparent, ${GOLD}, ${LIGHT_GOLD}, transparent)`,
                margin: "0 auto 26px",
                boxShadow: "0 2px 14px rgba(200,157,61,0.5)",
              }}
            />
          </Reveal>

          <Reveal delay={185}>
            <p
              style={{
                fontSize: "clamp(18px, 3vw, 26px)",
                color: "rgba(255,255,255,0.92)",
                fontWeight: 700,
                maxWidth: "720px",
                margin: "0 auto 14px",
                lineHeight: 1.5,
                fontFamily: FONT,
              }}
            >
              المرجع الوطني الأول للثقة الرقمية والتجارة الإلكترونية
            </p>
          </Reveal>

          <Reveal delay={205}>
            <p
              style={{
                fontSize: "clamp(15px, 2vw, 17px)",
                color: "rgba(255,255,255,0.66)",
                maxWidth: "560px",
                margin: "0 auto 26px",
                lineHeight: 1.8,
                fontFamily: FONT,
              }}
            >
              تحقق من موثوقية المتاجر والمنصات الرقمية — احمِ نفسك قبل أن تتعامل
            </p>
          </Reveal>

          <Reveal delay={228}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: "10px",
                maxWidth: "560px",
                margin: "0 auto 34px",
              }}
            >
              {["رسمي ومعتمد", "مجاني للمستهلك", "نتائج فورية"].map(t => (
                <span
                  key={t}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "7px",
                    background: "rgba(255,255,255,0.07)",
                    border: "1px solid rgba(255,255,255,0.16)",
                    borderRadius: "999px",
                    padding: "8px 15px",
                    fontSize: "13.5px",
                    fontWeight: 700,
                    color: "rgba(255,255,255,0.88)",
                    fontFamily: FONT,
                  }}
                >
                  <CheckCircle2 size={15} strokeWidth={2.3} style={{ color: LIGHT_GOLD }} />
                  {t}
                </span>
              ))}
            </div>
          </Reveal>

          <Reveal delay={262}>
            <SearchBar
              value={query}
              onChange={handleQueryChange}
              onSubmit={() => {
                const el = document.getElementById("directory");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
            />
          </Reveal>

          <Reveal delay={290}>
            <div
              style={{
                marginTop: "clamp(34px, 4vw, 48px)",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "18px",
                maxWidth: "780px",
                marginInline: "auto",
              }}
            >
              {([
                { icon: Building2,   num: orgs.length > 0 ? `${orgs.length}+` : "—", label: "جهة مسجلة",  sub: "محدّث لحظياً" },
                { icon: ShieldCheck, num: "موثوق", label: "بيانات رسمية", sub: "مصدر حكومي" },
                { icon: BadgeCheck,  num: "مجاني", label: "للمستهلك",     sub: "بدون رسوم" },
              ] as const).map(stat => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="yd-kpi"
                    style={{
                      position: "relative",
                      overflow: "hidden",
                      background: "rgba(255,255,255,0.07)",
                      border: "1px solid rgba(255,255,255,0.16)",
                      backdropFilter: "blur(10px)",
                      WebkitBackdropFilter: "blur(10px)",
                      borderRadius: "20px",
                      padding: "26px 24px 24px",
                      textAlign: "right",
                      boxShadow: "0 20px 46px rgba(0,0,0,0.20)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "16px",
                    }}
                  >
                    <div
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        insetInlineStart: 0,
                        top: 0,
                        bottom: 0,
                        width: "5px",
                        background: `linear-gradient(${GOLD}, ${LIGHT_GOLD})`,
                      }}
                    />
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                      <span
                        style={{
                          fontSize: "14.5px",
                          color: "rgba(255,255,255,0.78)",
                          fontWeight: 700,
                          fontFamily: FONT,
                        }}
                      >
                        {stat.label}
                      </span>
                      <span
                        style={{
                          width: "48px",
                          height: "48px",
                          flexShrink: 0,
                          borderRadius: "14px",
                          background: "rgba(232,201,111,0.16)",
                          border: "1px solid rgba(232,201,111,0.3)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: LIGHT_GOLD,
                        }}
                      >
                        <Icon size={22} strokeWidth={2.1} />
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: "clamp(40px, 4.8vw, 56px)",
                        fontWeight: 900,
                        color: LIGHT_GOLD,
                        lineHeight: 1,
                        letterSpacing: "-1.5px",
                      }}
                    >
                      {stat.num}
                    </div>
                    <div
                      style={{
                        display: "inline-flex",
                        alignSelf: "flex-start",
                        alignItems: "center",
                        gap: "7px",
                        padding: "5px 12px",
                        borderRadius: "999px",
                        background: "rgba(91,214,166,0.12)",
                        border: "1px solid rgba(91,214,166,0.30)",
                        fontSize: "11.5px",
                        color: "rgba(255,255,255,0.85)",
                        fontWeight: 700,
                        fontFamily: FONT,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="yd-kpi-dot"
                        style={{
                          width: "8px",
                          height: "8px",
                          borderRadius: "50%",
                          background: "#5BD6A6",
                          boxShadow: "0 0 0 3px rgba(91,214,166,0.18)",
                        }}
                      />
                      {stat.sub}
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── QUICK ACTIONS ────────────────────────────────── */}
      <section style={{ padding: "clamp(56px, 7vw, 92px) 24px", background: "#fff" }}>
        <div style={{ maxWidth: "1140px", margin: "0 auto" }}>
          <Reveal>
            <SectionHeading
              eyebrow="ابدأ الآن"
              title="ماذا تريد أن تفعل؟"
              subtitle="اختصارات سريعة لأكثر الخدمات استخداماً في منظومة يمن ضمان"
            />
          </Reveal>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))",
            gap: "22px",
            marginTop: "clamp(36px, 4vw, 48px)",
          }}>
            {([
              { icon: ShieldCheck,   label: "تحقق من جهة",     desc: "ابحث وتأكد من موثوقية أي متجر أو منصة قبل أن تتعامل معها.",     href: "/verify",                   accent: GREEN },
              { icon: AlertTriangle, label: "قدم شكوى",        desc: "سجّل شكواك ضد أي جهة وتابع حالتها خطوة بخطوة حتى الحل.",        href: "/consumer/union/complaint", accent: "#C27A0E" },
              { icon: Star,          label: "قيّم تجربتك",     desc: "شارك تقييمك وساعد آلاف المستهلكين على اتخاذ قرار آمن.",         href: "/consumer/union/evaluate",  accent: "#B8860B" },
              { icon: Award,         label: "احصل على اعتماد", desc: "تقدّم بطلب اعتماد رسمي يعزّز ثقة عملائك في منشأتك.",            href: "/accreditation",            accent: "#6B3FA0" },
              { icon: Building2,     label: "سجل منشأتك",      desc: "انضم إلى المنظومة الوطنية ووثّق نشاطك الرقمي رسمياً.",          href: "/register",                 accent: "#1A5F8A" },
              { icon: BookOpen,      label: "اعرف حقوقك",      desc: "تعرّف على حقوقك كمستهلك رقمي وكيفية حمايتها والمطالبة بها.",     href: "/consumer/",                accent: "#8B3A3A" },
            ] as const).map((action, i) => {
              const Icon = action.icon;
              return (
              <Reveal key={action.label} delay={i * 55}>
                <a
                  href={action.href}
                  className="yd-card yd-card-hover yd-action-card"
                  style={{
                    padding: "28px 24px",
                    textAlign: "right",
                    textDecoration: "none",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    gap: "16px",
                    height: "100%",
                    boxSizing: "border-box",
                  }}
                >
                  <div className="yd-icon-tile" style={{
                    width: "72px",
                    height: "72px",
                    background: `linear-gradient(135deg, ${action.accent}18, ${action.accent}0a)`,
                    border: `1px solid ${action.accent}2a`,
                    borderRadius: "20px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: action.accent,
                    flexShrink: 0,
                  }}>
                    <Icon size={36} strokeWidth={2.1} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <span style={{
                      display: "block",
                      fontSize: "18px",
                      fontWeight: 800,
                      color: action.accent,
                      fontFamily: FONT,
                      lineHeight: 1.35,
                      marginBottom: "8px",
                    }}>
                      {action.label}
                    </span>
                    <span style={{
                      display: "block",
                      fontSize: "13.5px",
                      fontWeight: 500,
                      color: "#6B7A73",
                      fontFamily: FONT,
                      lineHeight: 1.75,
                    }}>
                      {action.desc}
                    </span>
                  </div>
                  <span style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "7px",
                    fontSize: "13px",
                    fontWeight: 800,
                    color: action.accent,
                    fontFamily: FONT,
                  }}>
                    ابدأ الآن
                    <ArrowLeft className="yd-go" size={15} strokeWidth={2.4} />
                  </span>
                </a>
              </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── TEN STRATEGIC PILLARS ────────────────────────── */}
      <section style={{ padding: "clamp(72px, 10vw, 116px) 24px", background: "#F5F9F7" }}>
        <div style={{ maxWidth: "1180px", margin: "0 auto" }}>

          <Reveal>
            <SectionHeading
              icon={ShieldCheck}
              eyebrow="المخطط الرئيسي YD-001"
              title="الركائز العشر الاستراتيجية"
              subtitle="منظومة متكاملة من عشر ركائز تغطي دورة حياة المنشأة الرقمية كاملةً — من التأسيس إلى الثقة والتوسع"
            />
          </Reveal>

          {/* Pillars grid */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
            gap: "24px",
            marginTop: "clamp(52px, 6vw, 72px)",
          }}>
            {([
              { num: "01", icon: Search,      label: "البحث والتحقق",                   desc: "تحقق من موثوقية المتاجر والمنصات الرقمية قبل التعامل — ابحث بالاسم أو رقم السجل فوراً.",            href: "/verify",                accent: GREEN,    },
              { num: "02", icon: ShieldCheck, label: "منظومة الحماية الرقمية",           desc: "منظومة شاملة تحمي حقوق المستهلك الرقمي وتوفر آليات إنصاف وتعويض فعّالة.",                      href: "/ecosystem",             accent: GREEN,    },
              { num: "03", icon: BarChart3,   label: "مركز التقييم والثقة",              desc: "تقييمات مستقلة وموضوعية للمنشآت وفق معايير يمن ضمان الدولية.",                                    href: "/evaluation",            accent: GREEN,    },
              { num: "04", icon: Award,       label: "الاعتماد الرقمي",                 desc: "شهادات اعتماد رسمية تؤكد مصداقية المنشأة أمام المستهلكين والجهات الحكومية.",                       href: "/accreditation",         accent: GOLD,     },
              { num: "05", icon: Building2,   label: "بوابة المنشآت",                   desc: "سجّل منشأتك وانضم إلى منظومة يمن ضمان لاكتساب ثقة المستهلكين والشركاء.",                         href: "/register",              accent: GREEN,    },
              { num: "06", icon: BookOpen,    label: "دليل الجهات الموثوقة",             desc: "دليل شامل ومحدّث لجميع المنشآت المعتمدة من يمن ضمان عبر كل القطاعات.",                           href: "/directory",             accent: GOLD,     },
              { num: "07", icon: Store,       label: "السوق الرقمي الموثوق",            desc: "منصة التسويق المعتمدة — اعلن منشأتك ضمن بيئة رقمية آمنة وموثوقة.",                              href: "/marketplace",           accent: "#1B2E4B" },
              { num: "08", icon: Landmark,    label: "مركز خدمات المنشآت الرقمية",      desc: "البوابة الحكومية للتأسيس والتسجيل والتوثيق والإدارة لجميع المنشآت الرقمية.",                     href: "/enterprise-services",   accent: "#1B2E4B" },
              { num: "09", icon: Scale,       label: "الخدمات القانونية والامتثال",      desc: "الذراع القانوني للمنظومة — استشارات، عقود، سياسات، وتسوية نزاعات.",                             href: "/legal-services",        accent: "#4A1D96" },
              { num: "10", icon: Handshake,   label: "مركز الخدمات المهنية",            desc: "شبكة مستشارين معتمدين لتطوير المنشآت في كل المراحل — محاسبة، حوكمة، موارد بشرية، ودراسات.", href: "/professional-services", accent: "#4A1D96" },
            ] as const).map((pillar, i) => {
              const Icon = pillar.icon;
              return (
              <Reveal key={pillar.num} delay={(i % 2) * 60}>
                <Link
                  href={pillar.href}
                  style={{ textDecoration: "none", display: "block", height: "100%" }}
                >
                  <div
                    className="yd-card yd-card-hover"
                    style={{
                      padding: "30px",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "20px",
                      height: "100%",
                      boxSizing: "border-box",
                    }}
                  >
                    <div style={{ position: "relative", flexShrink: 0 }}>
                      <div className="yd-icon-tile" style={{
                        width: "64px", height: "64px",
                        background: `linear-gradient(135deg, ${pillar.accent}14, ${pillar.accent}07)`,
                        border: `1px solid ${pillar.accent}24`,
                        borderRadius: "18px",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        color: pillar.accent,
                      }}>
                        <Icon size={30} strokeWidth={2.1} />
                      </div>
                      <span style={{
                        position: "absolute", top: "-9px", insetInlineStart: "-9px",
                        minWidth: "26px", height: "26px", padding: "0 6px",
                        background: pillar.accent, color: "#fff", borderRadius: "999px",
                        fontSize: "11.5px", fontWeight: 900, fontFamily: FONT,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        boxShadow: "0 2px 6px rgba(0,0,0,0.18)",
                        border: "2px solid #fff",
                      }}>{pillar.num}</span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h3 style={{
                        color: TEXT, fontSize: "16.5px", fontWeight: 800,
                        margin: "0 0 7px", fontFamily: FONT, lineHeight: 1.35,
                      }}>{pillar.label}</h3>
                      <p style={{
                        color: "#6B7A73", fontSize: "13.5px", lineHeight: 1.75,
                        margin: "0 0 14px", fontFamily: FONT,
                      }}>{pillar.desc}</p>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: "7px",
                        color: pillar.accent, fontSize: "13px", fontWeight: 800, fontFamily: FONT,
                        background: `${pillar.accent}10`,
                        border: `1px solid ${pillar.accent}26`,
                        borderRadius: "999px",
                        padding: "8px 16px",
                      }}>
                        اعرف المزيد
                        <ArrowLeft className="yd-go" size={15} strokeWidth={2.4} />
                      </span>
                    </div>
                  </div>
                </Link>
              </Reveal>
              );
            })}
          </div>
        </div>
      </section>

            {/* ── DIRECTORY ─────────────────────────────────────── */}
      <section
        id="directory"
        style={{
          background: "#f5f9f7",
          padding: "64px 24px",
          borderTop: `1px solid ${GREEN}10`,
          borderBottom: `1px solid ${GREEN}10`,
        }}
      >
        <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
          <Reveal>
            <div style={{ marginBottom: "clamp(40px, 5vw, 56px)" }}>
              <SectionHeading
                eyebrow="دليل موثوق"
                title="دليل الجهات الموثوقة"
                subtitle="منشآت مرخصة وموثقة في منظومة يمن ضمان"
              />
            </div>
          </Reveal>

          {loading ? (
            <div style={{ textAlign: "center", padding: "60px 0" }}>
              <div
                style={{
                  display: "inline-block",
                  width: "36px",
                  height: "36px",
                  border: `3px solid ${GREEN}30`,
                  borderTopColor: GREEN,
                  borderRadius: "50%",
                  animation: "spin 0.8s linear infinite",
                }}
              />
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
              <div
                style={{
                  marginTop: "12px",
                  color: "#888",
                  fontFamily: FONT,
                  fontSize: "14px",
                }}
              >
                جارٍ التحميل...
              </div>
            </div>
          ) : error ? (
            <div
              style={{
                textAlign: "center",
                padding: "60px 0",
                color: "#999",
                fontFamily: FONT,
                fontSize: "14px",
              }}
            >
              تعذّر تحميل البيانات. يرجى المحاولة لاحقاً.
            </div>
          ) : orgs.length === 0 ? (
            query ? (
              <div style={{ textAlign: "center", padding: "60px 0" }}>
                <div style={{ marginBottom: "14px", display: "flex", justifyContent: "center", color: `${GREEN}66` }}>
                  <Search size={46} strokeWidth={1.7} />
                </div>
                <div style={{ color: "#888", fontFamily: FONT, fontSize: "15px" }}>
                  {`لا توجد نتائج لـ "${query}"`}
                </div>
              </div>
            ) : (
              <Reveal>
                <div
                  className="yd-card"
                  style={{
                    maxWidth: "640px",
                    margin: "0 auto",
                    textAlign: "center",
                    padding: "clamp(36px, 5vw, 54px) 28px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "18px",
                    background: "#fff",
                  }}
                >
                  <span style={{
                    width: "80px", height: "80px", borderRadius: "24px",
                    background: `linear-gradient(135deg, ${GREEN}14, ${GOLD}1f)`,
                    border: `1px solid ${GREEN}1f`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: GREEN, flexShrink: 0,
                  }}>
                    <Building2 size={38} strokeWidth={1.9} />
                  </span>
                  <span style={{
                    display: "inline-flex", alignItems: "center", gap: "7px",
                    background: `${GOLD}1c`, border: `1px solid ${GOLD}3d`,
                    color: "#8a6d1f", borderRadius: "999px", padding: "6px 15px",
                    fontSize: "12.5px", fontWeight: 800, fontFamily: FONT,
                  }}>
                    <Sparkles size={14} strokeWidth={2.3} />
                    قريباً
                  </span>
                  <h3 style={{
                    margin: 0, fontSize: "clamp(20px, 3vw, 24px)", fontWeight: 900,
                    color: GREEN, fontFamily: FONT, lineHeight: 1.4,
                  }}>
                    دليل الجهات الموثوقة قيد الإطلاق
                  </h3>
                  <p style={{
                    margin: 0, fontSize: "15px", lineHeight: 1.9, color: "#5B6B64",
                    fontFamily: FONT, maxWidth: "470px",
                  }}>
                    نعمل على توثيق واعتماد أوائل المنشآت الرقمية ضمن المنظومة الوطنية. كن من الجهات الرائدة — سجّل منشأتك الآن لتكون ضمن أول دليل وطني موثوق في الجمهورية اليمنية.
                  </p>
                  <a
                    href="/register"
                    className="yd-btn yd-btn-primary yd-btn-md"
                    style={{ fontFamily: FONT, marginTop: "4px" }}
                  >
                    <Building2 size={17} strokeWidth={2.2} />
                    سجّل منشأتك الآن
                  </a>
                </div>
              </Reveal>
            )
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                gap: "16px",
              }}
            >
              {orgs.map(org => (
                <OrgCard key={org._id} org={org} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────── */}
      <section style={{ padding: "clamp(58px, 7vw, 92px) 24px" }}>
        <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
          <Reveal>
            <SectionHeading
              eyebrow="آلية العمل"
              title="كيف يعمل يمن ضمان؟"
              subtitle="أربع خطوات واضحة من تسجيل المنشأة حتى حماية المستهلك"
            />
          </Reveal>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
              gap: "24px",
              marginTop: "clamp(40px, 5vw, 56px)",
            }}
          >
            {([
              {
                icon: ClipboardList,
                step: "١",
                title: "تسجيل المنشأة",
                desc: "تتقدم الجهات التجارية بطلب تسجيل مع الوثائق اللازمة",
              },
              {
                icon: SearchCheck,
                step: "٢",
                title: "التحقق والمراجعة",
                desc: "يراجع فريق يمن ضمان البيانات والوثائق بدقة",
              },
              {
                icon: BadgeCheck,
                step: "٣",
                title: "منح الشهادة",
                desc: "تحصل الجهة المؤهلة على درجة ثقة وشهادة رقمية",
              },
              {
                icon: ShieldCheck,
                step: "٤",
                title: "حماية المستهلك",
                desc: "يمكن للمستهلكين التحقق والإبلاغ والشكوى بكل يسر",
              },
            ] as const).map((item, i) => {
              const Icon = item.icon;
              return (
              <Reveal key={item.step} delay={i * 70}>
                <div
                  className="yd-card"
                  style={{
                    textAlign: "center",
                    padding: "34px 22px",
                    height: "100%",
                    boxSizing: "border-box",
                  }}
                >
                  <div
                    style={{
                      position: "relative",
                      width: "64px",
                      height: "64px",
                      margin: "0 auto 18px",
                      background: `linear-gradient(135deg, ${GREEN}16, ${GREEN}08)`,
                      borderRadius: "18px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: GREEN,
                      border: `1px solid ${GREEN}1A`,
                    }}
                  >
                    <Icon size={28} strokeWidth={2.1} />
                    <span
                      style={{
                        position: "absolute",
                        top: "-10px",
                        insetInlineEnd: "-10px",
                        width: "26px",
                        height: "26px",
                        background: GREEN,
                        color: "#fff",
                        borderRadius: "999px",
                        fontSize: "12px",
                        fontWeight: 900,
                        fontFamily: FONT,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "0 3px 8px rgba(13,92,70,0.3)",
                      }}
                    >
                      {item.step}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: "11px",
                      color: GOLD,
                      fontWeight: 700,
                      marginBottom: "6px",
                      fontFamily: FONT,
                      letterSpacing: "1px",
                    }}
                  >
                    الخطوة {item.step}
                  </div>
                  <h3
                    style={{
                      fontSize: "18px",
                      fontWeight: 800,
                      color: TEXT,
                      margin: "0 0 10px",
                      fontFamily: FONT,
                    }}
                  >
                    {item.title}
                  </h3>
                  <p
                    style={{
                      fontSize: "14px",
                      color: "#5B6B64",
                      margin: 0,
                      lineHeight: 1.75,
                      fontFamily: FONT,
                    }}
                  >
                    {item.desc}
                  </p>
                </div>
              </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <MegaFooter />
    </div>
  );
}

function WithBackNav({ Page }: { Page: React.ComponentType }) {
  return (
    <>
      <BackNav />
      <Page />
      <MegaFooter />
    </>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/verify">
        <WithBackNav Page={SearchVerifyPage} />
      </Route>
      <Route path="/ecosystem/consumer-union">
        <WithBackNav Page={ConsumerUnionPage} />
      </Route>
      <Route path="/ecosystem/platform-union">
        <WithBackNav Page={PlatformUnionPage} />
      </Route>
      <Route path="/ecosystem/logistics-union">
        <WithBackNav Page={LogisticsUnionPage} />
      </Route>
      <Route path="/ecosystem/delivery-union">
        <WithBackNav Page={DeliveryUnionPage} />
      </Route>
      <Route path="/ecosystem/services-union">
        <WithBackNav Page={ServicesUnionPage} />
      </Route>
      <Route path="/ecosystem/dispute-center">
        <WithBackNav Page={DisputeCenterPage} />
      </Route>
      <Route path="/ecosystem">
        <WithBackNav Page={EcosystemPage} />
      </Route>
      <Route path="/self-assessment">
        <WithBackNav Page={SelfAssessmentPage} />
      </Route>
      <Route path="/evaluation">
        <WithBackNav Page={EvaluationPage} />
      </Route>
      <Route path="/accreditation">
        <WithBackNav Page={AccreditationPage} />
      </Route>
      <Route path="/register">
        <WithBackNav Page={RegisterPage} />
      </Route>
      <Route path="/consulting">
        <WithBackNav Page={ConsultingPage} />
      </Route>
      <Route path="/marketplace">
        <WithBackNav Page={MarketplacePage} />
      </Route>
      <Route path="/policies">
        <WithBackNav Page={PoliciesPage} />
      </Route>
      <Route path="/account" component={AccountPage} />
      <Route path="/about">
        <WithBackNav Page={AboutPage} />
      </Route>
      <Route path="/user-policies">
        <WithBackNav Page={UserPoliciesPage} />
      </Route>
      <Route path="/directory">
        <WithBackNav Page={DirectoryPage} />
      </Route>
      <Route path="/trust-index">
        <WithBackNav Page={TrustIndexPage} />
      </Route>
      <Route path="/enterprise-services">
        <WithBackNav Page={EnterpriseServicesPage} />
      </Route>
      <Route path="/legal-services">
        <WithBackNav Page={LegalServicesPage} />
      </Route>
      <Route path="/professional-services">
        <WithBackNav Page={ProfessionalServicesPage} />
      </Route>
      <Route path="/faq">
        <WithBackNav Page={FaqPage} />
      </Route>
      <Route path="/contact">
        <WithBackNav Page={ContactPage} />
      </Route>
      <Route path="/membership">
        <WithBackNav Page={MembershipPage} />
      </Route>
      <Route path="/charter">
        <WithBackNav Page={CharterPage} />
      </Route>
      <Route>
        <HomePage />
      </Route>
    </Switch>
  );
}

export default function App() {
  const base = import.meta.env.BASE_URL;
  return (
    <WouterRouter base={base.replace(/\/$/, "")}>
      <a href="#main-content" className="skip-link">
        تخطَّ إلى المحتوى الرئيسي
      </a>
      <NationalBar
        homeHref={base}
        links={[
          { label: "عن المنصة", href: `${base}about` },
          { label: "الميثاق", href: `${base}charter` },
          { label: "اتصل بنا", href: `${base}contact` },
        ]}
      />
      <main id="main-content" tabIndex={-1}>
        <Router />
      </main>
      <MobileBottomNav />
      <DigitalAssistant audience="public" />
    </WouterRouter>
  );
}
