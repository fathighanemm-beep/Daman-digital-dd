import { useState, useEffect } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import "./index.css";
import { GREEN, DARK_GREEN, GOLD, LIGHT_GOLD, BG, TEXT, FONT } from "@workspace/design-system";
import { DigitalAssistant, NationalBar } from "@workspace/design-system/components";

const queryClient = new QueryClient();

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// ── Types ──────────────────────────────────────────────────────────────────
interface Course {
  _id: string;
  Title: string;
  Description: string;
  Track: "ecommerce" | "cybersecurity" | "consumer-rights";
  Level: string;
  Duration: string;
  VideoUrl: string;
  ThumbnailUrl: string;
  Order: number;
  IsPublished: boolean;
}

interface TrackData {
  label: string;
  courses: Course[];
}

interface CoursesResponse {
  byTrack: Record<string, TrackData>;
  total: number;
}

// ── Track visuals ──────────────────────────────────────────────────────────
const TRACK_META: Record<string, { emoji: string; color: string; bg: string; border: string }> = {
  "ecommerce":       { emoji: "🛒", color: "#0D5C46", bg: "linear-gradient(135deg,#0D5C46 0%,#1a7a5e 100%)", border: "#0D5C4630" },
  "cybersecurity":   { emoji: "🔒", color: "#1a3a8f", bg: "linear-gradient(135deg,#1a3a8f 0%,#2952c7 100%)", border: "#1a3a8f30" },
  "consumer-rights": { emoji: "⚖️", color: "#7B3F00", bg: "linear-gradient(135deg,#7B3F00 0%,#a85700 100%)", border: "#7B3F0030" },
};

const LEVEL_COLORS: Record<string, { bg: string; color: string }> = {
  "مستوى مبتدئ": { bg: "#E8F4F0", color: "#0D5C46" },
  "مستوى متوسط": { bg: "#FDF5E4", color: "#B8860B" },
  "مستوى متقدم": { bg: "#FDE8E8", color: "#B22222" },
};

// ── CourseCard ─────────────────────────────────────────────────────────────
function CourseCard({ course, track }: { course: Course; track: string }) {
  const meta    = TRACK_META[track] ?? TRACK_META["ecommerce"];
  const levelSt = LEVEL_COLORS[course.Level] ?? { bg: "#F0F0F0", color: "#666" };
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "#fff",
        borderRadius: "20px",
        overflow: "hidden",
        border: `1.5px solid ${hovered ? meta.color + "50" : "#E8EEF0"}`,
        boxShadow: hovered
          ? `0 12px 32px ${meta.color}20`
          : "0 2px 10px rgba(0,0,0,0.05)",
        transition: "all 0.25s ease",
        transform: hovered ? "translateY(-4px)" : "translateY(0)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Thumbnail / gradient header */}
      <div
        style={{
          height: "140px",
          background: course.ThumbnailUrl ? `url(${course.ThumbnailUrl}) center/cover` : meta.bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        {!course.ThumbnailUrl && (
          <span style={{ fontSize: "52px", filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.2))" }}>
            {meta.emoji}
          </span>
        )}
        <div
          style={{
            position: "absolute",
            top: "12px",
            right: "12px",
            background: "rgba(255,255,255,0.92)",
            borderRadius: "20px",
            padding: "3px 10px",
            fontSize: "11px",
            fontWeight: "700",
            color: levelSt.color,
            fontFamily: FONT,
          }}
        >
          {course.Level}
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: "20px", flex: 1, display: "flex", flexDirection: "column", gap: "12px" }}>
        <h3
          style={{
            margin: 0,
            fontSize: "16px",
            fontWeight: "800",
            color: TEXT,
            fontFamily: FONT,
            lineHeight: 1.4,
          }}
        >
          {course.Title}
        </h3>
        <p
          style={{
            margin: 0,
            fontSize: "13px",
            color: "#666",
            lineHeight: 1.7,
            fontFamily: FONT,
            flex: 1,
          }}
        >
          {course.Description}
        </p>

        {/* Footer row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "4px" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              fontSize: "12px",
              color: "#888",
              fontFamily: FONT,
            }}
          >
            <span>⏱</span> {course.Duration}
          </span>
          <button
            style={{
              background: meta.color,
              color: "#fff",
              border: "none",
              borderRadius: "30px",
              padding: "8px 18px",
              fontSize: "13px",
              fontWeight: "700",
              fontFamily: FONT,
              cursor: "pointer",
              transition: "opacity 0.2s",
            }}
            onMouseEnter={e => (e.currentTarget.style.opacity = "0.85")}
            onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
          >
            ابدأ التعلم
          </button>
        </div>
      </div>
    </div>
  );
}

// ── TrackSection ───────────────────────────────────────────────────────────
function TrackSection({ trackKey, data }: { trackKey: string; data: TrackData }) {
  const meta = TRACK_META[trackKey] ?? TRACK_META["ecommerce"];

  return (
    <section style={{ marginBottom: "60px" }}>
      {/* Track header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          marginBottom: "28px",
        }}
      >
        <div
          style={{
            width: "52px",
            height: "52px",
            borderRadius: "14px",
            background: meta.bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "24px",
            flexShrink: 0,
          }}
        >
          {meta.emoji}
        </div>
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: "22px",
              fontWeight: "900",
              color: meta.color,
              fontFamily: FONT,
              lineHeight: 1.2,
            }}
          >
            {data.label}
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "#888", fontFamily: FONT }}>
            {data.courses.length} دورة تدريبية
          </p>
        </div>
        <div
          style={{
            marginRight: "auto",
            height: "2px",
            flex: 1,
            background: `linear-gradient(90deg, ${meta.color}60, transparent)`,
            marginLeft: "12px",
          }}
        />
      </div>

      {/* Course cards grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: "20px",
        }}
      >
        {data.courses.map((course) => (
          <CourseCard key={course._id} course={course} track={trackKey} />
        ))}
      </div>
    </section>
  );
}

// ── Hero ───────────────────────────────────────────────────────────────────
function Hero({ total }: { total: number }) {
  return (
    <div
      style={{
        background: `linear-gradient(135deg, ${GREEN} 0%, ${DARK_GREEN} 60%, #071f18 100%)`,
        padding: "72px 24px 64px",
        textAlign: "center",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Decorative arcs */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 60% 60% at 50% 110%, rgba(200,157,61,0.18) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "-80px",
          right: "-80px",
          width: "300px",
          height: "300px",
          borderRadius: "50%",
          border: `1px solid ${GOLD}20`,
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "-100px",
          left: "-60px",
          width: "260px",
          height: "260px",
          borderRadius: "50%",
          border: `1px solid ${GOLD}15`,
          pointerEvents: "none",
        }}
      />

      <div style={{ position: "relative", maxWidth: "680px", margin: "0 auto" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            background: `${GOLD}22`,
            border: `1px solid ${GOLD}40`,
            borderRadius: "30px",
            padding: "6px 18px",
            fontSize: "13px",
            fontWeight: "700",
            color: LIGHT_GOLD,
            fontFamily: FONT,
            marginBottom: "24px",
          }}
        >
          🎓 تعلّم وتطور رقمياً
        </div>

        <h1
          style={{
            fontSize: "clamp(28px, 5vw, 44px)",
            fontWeight: "900",
            color: "#fff",
            fontFamily: FONT,
            margin: "0 0 16px",
            lineHeight: 1.3,
          }}
        >
          الأكاديمية الرقمية
          <br />
          <span style={{ color: LIGHT_GOLD }}>يمن ضمان</span>
        </h1>

        <p
          style={{
            fontSize: "16px",
            color: "rgba(255,255,255,0.78)",
            fontFamily: FONT,
            lineHeight: 1.8,
            margin: "0 0 36px",
          }}
        >
          منصة تعليمية متخصصة في التجارة الإلكترونية، الأمن السيبراني، وحقوق المستهلك — بالعربية
        </p>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "20px",
            flexWrap: "wrap",
          }}
        >
          {[
            { icon: "📚", value: `${total}+`, label: "دورة تدريبية" },
            { icon: "🎯", value: "3", label: "مسارات تعليمية" },
            { icon: "🇾🇪", value: "100%", label: "محتوى عربي" },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: "16px",
                padding: "16px 24px",
                textAlign: "center",
                minWidth: "100px",
              }}
            >
              <div style={{ fontSize: "24px", marginBottom: "4px" }}>{stat.icon}</div>
              <div
                style={{
                  fontSize: "22px",
                  fontWeight: "900",
                  color: LIGHT_GOLD,
                  fontFamily: FONT,
                  lineHeight: 1,
                }}
              >
                {stat.value}
              </div>
              <div
                style={{
                  fontSize: "12px",
                  color: "rgba(255,255,255,0.65)",
                  fontFamily: FONT,
                  marginTop: "4px",
                }}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Global Platform Bar ────────────────────────────────────────────────────
const PLATFORM_LINKS = [
  { href: "/",              label: "الرئيسية" },
  { href: "/ecosystem",     label: "منظومة الحماية" },
  { href: "/evaluation",    label: "التقييم والتوكيد" },
  { href: "/accreditation", label: "الاعتماد والثقة" },
  { href: "/consumer/",     label: "حماية المستهلك" },
  { href: "/register",      label: "بوابة المنشآت" },
  { href: "/academy/",      label: "الأكاديمية", active: true },
];

function PlatformBar() {
  return (
    <div style={{ background: "#0a4235", borderBottom: "1px solid rgba(200,157,61,0.2)", fontFamily: FONT, direction: "rtl" }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 24px", height: "38px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "2px", overflow: "hidden", minWidth: 0 }}>
          <a href="/" style={{ color: "rgba(255,255,255,0.92)", textDecoration: "none", padding: "4px 10px", fontSize: "12px", fontWeight: "800", fontFamily: FONT, whiteSpace: "nowrap", flexShrink: 0 }}>
            🛡️ يمن ضمان
          </a>
          <div style={{ width: "1px", height: "14px", background: "rgba(255,255,255,0.18)", margin: "0 4px", flexShrink: 0 }} />
          {PLATFORM_LINKS.map(l => (
            <a key={l.href} href={l.href} style={{ color: l.active ? "#C89D3D" : "rgba(255,255,255,0.65)", textDecoration: "none", padding: "4px 9px", borderRadius: "6px", fontSize: "12px", fontWeight: l.active ? "700" : "600", fontFamily: FONT, whiteSpace: "nowrap", background: l.active ? "rgba(200,157,61,0.12)" : "transparent" }}>
              {l.label}
            </a>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
          <a href="/merchant/login" style={{ color: "rgba(255,255,255,0.72)", fontSize: "12px", fontFamily: FONT, fontWeight: "600", textDecoration: "none", padding: "4px 10px", border: "1px solid rgba(255,255,255,0.18)", borderRadius: "6px", whiteSpace: "nowrap" }}>
            تسجيل الدخول
          </a>
          <a href="/register" style={{ color: "#0a4235", background: "#C89D3D", fontSize: "12px", fontFamily: FONT, fontWeight: "700", textDecoration: "none", padding: "4px 12px", borderRadius: "6px", whiteSpace: "nowrap" }}>
            حساب جديد
          </a>
        </div>
      </div>
    </div>
  );
}

// ── AcademyHome ────────────────────────────────────────────────────────────
function AcademyHome() {
  const { data, isLoading, error } = useQuery<CoursesResponse>({
    queryKey: ["public-courses"],
    queryFn: async () => {
      const res = await fetch("/api/public/courses");
      if (!res.ok) throw new Error("فشل تحميل الدورات");
      return res.json();
    },
  });

  const total = data?.total ?? 0;
  const tracks = Object.entries(TRACK_META).map(([key]) => ({
    key,
    data: data?.byTrack?.[key],
  }));

  return (
    <div
      style={{
        minHeight: "100dvh",
        background: BG,
        fontFamily: FONT,
        color: TEXT,
        direction: "rtl",
      }}
    >
      <PlatformBar />

      {/* Header */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 30,
          background: GREEN,
          boxShadow: "0 2px 12px rgba(0,0,0,0.15)",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            padding: "0 24px",
            height: "60px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <a
            href="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              textDecoration: "none",
            }}
          >
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: `${GOLD}30`,
                border: `1.5px solid ${GOLD}60`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "18px",
              }}
            >
              🎓
            </div>
            <div>
              <div
                style={{
                  color: "#fff",
                  fontWeight: "800",
                  fontSize: "15px",
                  fontFamily: FONT,
                  lineHeight: 1.1,
                }}
              >
                الأكاديمية الرقمية
              </div>
              <div
                style={{
                  color: LIGHT_GOLD,
                  fontSize: "10px",
                  fontWeight: "700",
                  letterSpacing: "1px",
                  fontFamily: FONT,
                }}
              >
                YEMEN DAMAN
              </div>
            </div>
          </a>

          <a
            href="/"
            style={{
              color: "rgba(255,255,255,0.75)",
              fontSize: "13px",
              fontWeight: "600",
              textDecoration: "none",
              fontFamily: FONT,
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            ← الصفحة الرئيسية
          </a>
        </div>
        <div
          style={{
            height: "3px",
            background: `linear-gradient(90deg, transparent, ${GOLD}, ${LIGHT_GOLD}, ${GOLD}, transparent)`,
          }}
        />
      </header>

      {/* Hero */}
      <Hero total={total} />

      {/* Content */}
      <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "60px 24px" }}>
        {isLoading && (
          <div style={{ textAlign: "center", padding: "80px 0" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                border: `4px solid ${GREEN}20`,
                borderTopColor: GREEN,
                borderRadius: "50%",
                margin: "0 auto 16px",
                animation: "spin 0.8s linear infinite",
              }}
            />
            <p style={{ color: "#888", fontFamily: FONT }}>جاري تحميل الدورات…</p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        )}

        {error && (
          <div
            style={{
              textAlign: "center",
              padding: "60px 24px",
              background: "#fff",
              borderRadius: "20px",
              border: "1px solid #FFE0E0",
            }}
          >
            <div style={{ fontSize: "48px", marginBottom: "12px" }}>⚠️</div>
            <p style={{ color: "#B22222", fontFamily: FONT, fontWeight: "700" }}>
              تعذّر تحميل الدورات في الوقت الحالي
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{
                marginTop: "16px",
                background: GREEN,
                color: "#fff",
                border: "none",
                borderRadius: "30px",
                padding: "10px 24px",
                fontSize: "14px",
                fontWeight: "700",
                cursor: "pointer",
                fontFamily: FONT,
              }}
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {data && tracks.map(({ key, data: td }) =>
          td && td.courses.length > 0 ? (
            <TrackSection key={key} trackKey={key} data={td} />
          ) : null
        )}

        {/* Call to action */}
        {!isLoading && !error && (
          <div
            style={{
              background: `linear-gradient(135deg, ${GREEN} 0%, ${DARK_GREEN} 100%)`,
              borderRadius: "24px",
              padding: "48px 32px",
              textAlign: "center",
              marginTop: "20px",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "radial-gradient(ellipse 70% 70% at 50% 120%, rgba(200,157,61,0.2) 0%, transparent 70%)",
              }}
            />
            <h2
              style={{
                color: "#fff",
                fontSize: "24px",
                fontWeight: "900",
                fontFamily: FONT,
                margin: "0 0 12px",
                position: "relative",
              }}
            >
              هل أنت تاجر أو منصة؟
            </h2>
            <p
              style={{
                color: "rgba(255,255,255,0.75)",
                fontSize: "14px",
                fontFamily: FONT,
                margin: "0 0 28px",
                lineHeight: 1.8,
                position: "relative",
              }}
            >
              سجّل منشأتك في يمن ضمان واحصل على شهادة الثقة الرقمية
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: "12px",
                flexWrap: "wrap",
                position: "relative",
              }}
            >
              <a
                href="/register"
                style={{
                  background: GOLD,
                  color: "#fff",
                  padding: "12px 28px",
                  borderRadius: "30px",
                  fontSize: "14px",
                  fontWeight: "800",
                  textDecoration: "none",
                  fontFamily: FONT,
                }}
              >
                تسجيل المنشأة
              </a>
              <a
                href="/"
                style={{
                  background: "rgba(255,255,255,0.12)",
                  color: "#fff",
                  padding: "12px 28px",
                  borderRadius: "30px",
                  fontSize: "14px",
                  fontWeight: "700",
                  textDecoration: "none",
                  fontFamily: FONT,
                  border: "1px solid rgba(255,255,255,0.2)",
                }}
              >
                الصفحة الرئيسية
              </a>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer
        style={{
          textAlign: "center",
          padding: "24px",
          color: "#999",
          fontSize: "12px",
          fontFamily: FONT,
          borderTop: "1px solid #E8EEF0",
        }}
      >
        يمن ضمان © {new Date().getFullYear()} — الأكاديمية الرقمية
      </footer>
    </div>
  );
}

// ── Router ─────────────────────────────────────────────────────────────────
function Router() {
  return (
    <Switch>
      <Route path="/" component={AcademyHome} />
      <Route>
        <div style={{ textAlign: "center", padding: "80px 24px", fontFamily: FONT }}>
          <h1 style={{ fontSize: "32px", color: TEXT }}>٤٠٤</h1>
          <p style={{ color: "#888" }}>الصفحة غير موجودة</p>
          <a href={BASE + "/"} style={{ color: GREEN, fontWeight: "700" }}>
            العودة للأكاديمية
          </a>
        </div>
      </Route>
    </Switch>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <a href="#main-content" className="skip-link">
          تخطَّ إلى المحتوى الرئيسي
        </a>
        <NationalBar homeHref="/" />
        <DigitalAssistant audience="academy" />
        <div id="main-content">
          <Router />
        </div>
      </WouterRouter>
    </QueryClientProvider>
  );
}
