import React, { useState } from "react";
import { useLocation } from "wouter";
import { setTokens } from "@/lib/auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, X, Eye, EyeOff, KeyRound, Phone, ArrowRight } from "lucide-react";
import { useLogin } from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";

const GREEN      = "#0D5C46";
const GOLD       = "#C89D3D";
const LIGHT_GOLD = "#E8C96F";
const BG         = "#FDFCF8";
const TEXT       = "#1A1A1A";
const FONT       = "'Cairo', sans-serif";

const LOGO_SRC = `${import.meta.env.BASE_URL}logo.png`;

const loginSchema = z.object({
  Mobile:   z.string().min(1, "رقم الجوال مطلوب"),
  Password: z.string().min(1, "كلمة المرور مطلوبة"),
});

// ── About Modal ────────────────────────────────────────────────────────────────
function AboutModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl"
        style={{ background: BG, maxHeight: "90dvh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-8 pt-8 pb-6 text-center"
          style={{ background: `linear-gradient(160deg, #0a3d2e 0%, ${GREEN} 100%)` }}>
          <img src={LOGO_SRC} alt="يمن ضمان"
            className="h-32 w-auto object-contain rounded-md shadow-sm mx-auto mb-4"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
          <h2 className="text-2xl font-extrabold" style={{ color: "#fff", fontFamily: FONT }}>من نحن</h2>
          <p className="text-sm mt-1" style={{ color: LIGHT_GOLD, fontFamily: FONT }}>يمن ضمان — YEMEN DAMAN</p>
        </div>
        <button onClick={onClose}
          className="absolute top-4 left-4 h-8 w-8 flex items-center justify-center rounded-full transition-colors"
          style={{ background: "rgba(255,255,255,0.15)", color: "#fff" }}>
          <X className="h-4 w-4" />
        </button>
        <div className="px-8 py-6 space-y-6" style={{ fontFamily: FONT }}>
          <section>
            <div className="flex items-center gap-2 mb-3">
              <div className="h-5 w-1 rounded-full" style={{ background: GOLD }} />
              <h3 className="text-base font-extrabold" style={{ color: GREEN }}>رؤيتنا</h3>
            </div>
            <p className="text-sm leading-relaxed" style={{ color: TEXT, lineHeight: "1.9" }}>
              أن تكون يمن ضمان المرجع الوطني الأول للثقة الرقمية والتجارة الإلكترونية في اليمن.
            </p>
          </section>
          <div className="h-px" style={{ background: "#E0EAE7" }} />
          <section>
            <div className="flex items-center gap-2 mb-3">
              <div className="h-5 w-1 rounded-full" style={{ background: GOLD }} />
              <h3 className="text-base font-extrabold" style={{ color: GREEN }}>رسالتنا</h3>
            </div>
            <ul className="mt-2 space-y-1.5 text-sm" style={{ color: TEXT }}>
              {["رفع مستوى الثقة","تحسين الأداء","حماية العملاء","تمكين المتاجر","تعزيز الاقتصاد الرقمي"]
                .map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full flex-shrink-0" style={{ background: GOLD }} />
                  {item}
                </li>
              ))}
            </ul>
          </section>
          <div className="h-px" style={{ background: "#E0EAE7" }} />
          <section>
            <div className="flex items-center gap-2 mb-3">
              <div className="h-5 w-1 rounded-full" style={{ background: GOLD }} />
              <h3 className="text-base font-extrabold" style={{ color: GREEN }}>قيمنا</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {["الشفافية","الحياد","الابتكار","الموثوقية","الاحترافية","التمكين"].map((v) => (
                <span key={v} className="px-3 py-1.5 rounded-lg text-sm font-bold"
                  style={{ background: "#E8F4F0", color: GREEN, border: `1px solid #A3CCBF` }}>
                  {v}
                </span>
              ))}
            </div>
          </section>
        </div>
        <div className="px-8 pb-8">
          <button onClick={onClose} className="w-full h-12 rounded-xl text-sm font-bold"
            style={{ background: GREEN, color: "#fff", fontFamily: FONT, border: "none", cursor: "pointer" }}>
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Forgot Password Panel ──────────────────────────────────────────────────────
type ForgotStep = "form" | "sent";

function ForgotPasswordPanel({ onBack }: { onBack: () => void }) {
  const [mobile, setMobile]           = useState("");
  const [step, setStep]               = useState<ForgotStep>("form");
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState("");
  const [devPassword, setDevPassword] = useState("");

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!mobile.trim()) { setError("يرجى إدخال رقم الجوال."); return; }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ Mobile: mobile.trim() }),
      });
      const data = await res.json() as { message?: string; devPassword?: string };
      if (data.devPassword) setDevPassword(data.devPassword);
      setStep("sent");
    } catch {
      setError("تعذر الاتصال. يرجى المحاولة لاحقاً.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <button onClick={onBack} style={{ color: GREEN, background: "none", border: "none", cursor: "pointer", padding: 0 }}>
          <ArrowRight className="h-5 w-5" />
        </button>
        <h2 className="text-base font-extrabold" style={{ color: TEXT, fontFamily: FONT }}>
          استعادة كلمة المرور
        </h2>
      </div>

      {step === "sent" ? (
        <div style={{ textAlign: "center", padding: "16px 0" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📱</div>
          <h3 style={{ color: GREEN, fontWeight: 900, fontSize: 16, marginBottom: 8, fontFamily: FONT }}>
            تم إنشاء كلمة المرور المؤقتة
          </h3>
          <p style={{ color: "#666", fontSize: 13, lineHeight: 1.7, fontFamily: FONT }}>
            إذا كان الرقم مسجلاً لدينا، سيُرسَل لك رمز مؤقت عبر الرسائل النصية قريباً.
            <br />
            سجّل الدخول بها وسيُطلب منك تغييرها فوراً.
          </p>

          {/* DEV BANNER — only when backend returns devPassword */}
          {devPassword && (
            <div style={{
              background: "#FFFBEB", border: "2px dashed #F59E0B",
              borderRadius: 10, padding: "14px 16px", margin: "16px 0", textAlign: "right",
            }}>
              <p style={{ color: "#92400E", fontSize: 11, fontWeight: 700, margin: "0 0 6px", fontFamily: FONT }}>
                🛠 وضع التطوير — كلمة المرور المؤقتة
              </p>
              <p style={{ color: "#78350F", fontSize: 11, margin: "0 0 8px", lineHeight: 1.6, fontFamily: FONT }}>
                لا يوجد SMS gateway حقيقي حتى الآن. كلمة المرور المؤقتة:
              </p>
              <span style={{
                display: "block", fontFamily: "monospace", fontSize: 20, fontWeight: 900,
                color: "#92400E", background: "#FEF3C7", borderRadius: 8,
                padding: "8px 14px", letterSpacing: "0.15em",
              }}>
                {devPassword}
              </span>
            </div>
          )}

          <button
            onClick={onBack}
            className="mt-5 w-full h-11 rounded-xl text-sm font-bold"
            style={{ background: GREEN, color: "#fff", border: "none", cursor: "pointer", fontFamily: FONT }}
          >
            العودة لتسجيل الدخول
          </button>
        </div>
      ) : (
        <>
          <p style={{ color: "#666", fontSize: 13, fontFamily: FONT }}>
            أدخل رقم الجوال المسجّل وسنرسل لك كلمة مرور مؤقتة عبر الرسائل النصية.
          </p>
          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className="block text-sm font-bold mb-1.5" style={{ color: TEXT, fontFamily: FONT }}>
                رقم الجوال
              </label>
              <div style={{ position: "relative" }}>
                <Phone className="absolute top-3.5 right-3 h-4 w-4" style={{ color: "#999" }} />
                <Input
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="أدخل رقم الجوال المسجّل"
                  className="h-12 text-base rounded-xl pr-9"
                  style={{ border: "1.5px solid #E0EAE7", fontFamily: FONT, direction: "ltr", textAlign: "right" }}
                />
              </div>
              {error && (
                <p className="text-xs mt-1" style={{ color: "#DC2626", fontFamily: FONT }}>⚠️ {error}</p>
              )}
            </div>
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 text-base font-bold rounded-xl"
              style={{ background: GREEN, color: "#fff", fontFamily: FONT, border: "none" }}
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "إرسال كلمة المرور المؤقتة"}
            </Button>
          </form>
        </>
      )}
    </div>
  );
}

// ── Main Login Page ────────────────────────────────────────────────────────────
export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const loginMutation = useLogin();
  const [showAbout, setShowAbout]       = useState(false);
  const [showForgot, setShowForgot]     = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { Mobile: "", Password: "" },
  });

  const onSubmit = (values: z.infer<typeof loginSchema>) => {
    loginMutation.mutate(
      { data: values },
      {
        onSuccess: (result) => {
          const r = result as any;
          setTokens(r.token, r.refreshToken ?? "", r.user ?? {});

          // ── Forced password reset flow ─────────────────────────────────────
          if (r.passwordChanged === false) {
            localStorage.setItem("yd_admin_needs_reset", "true");
            toast({
              title: "مطلوب تغيير كلمة المرور",
              description: "تم تسجيل الدخول بكلمة مرور مؤقتة. يجب تعيين كلمة مرور جديدة.",
            });
            setLocation("/force-reset-password");
          } else {
            localStorage.removeItem("yd_admin_needs_reset");
            toast({ title: "مرحباً بك", description: "تم الدخول بنجاح إلى لوحة الإدارة." });
            setLocation("/dashboard");
          }
        },
        onError: (error) => {
          toast({
            title: "فشل تسجيل الدخول",
            description: (error as any).message || "رقم الجوال أو كلمة المرور غير صحيحة.",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <>
      {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}

      <div
        className="min-h-[100dvh] flex items-center justify-center p-4"
        style={{ background: BG, fontFamily: FONT }}
      >
        <div className="w-full max-w-sm">

          {/* Brand Header */}
          <div
            className="rounded-t-2xl px-8 pt-10 pb-8 text-center"
            style={{ background: `linear-gradient(160deg, #0a3d2e 0%, ${GREEN} 100%)` }}
          >
            <img
              src={LOGO_SRC} alt="يمن ضمان"
              className="h-32 w-auto object-contain rounded-md shadow-sm mx-auto mb-4"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
              data-testid="img-logo"
            />
            <h1 className="text-3xl font-extrabold leading-tight"
              style={{ color: "#fff", fontFamily: FONT }} data-testid="text-login-title">
              يمن ضمان
            </h1>
            <p className="mt-1 text-sm font-bold tracking-widest uppercase"
              style={{ color: LIGHT_GOLD, letterSpacing: "0.15em" }}>YEMEN DAMAN</p>
            <div className="mx-auto mt-5 h-px w-16 rounded-full" style={{ background: GOLD, opacity: 0.6 }} />
            <p className="mt-3 text-sm" style={{ color: "rgba(255,255,255,0.65)" }}>
              لوحة تحكم الإدارة
            </p>
          </div>

          {/* Form Card */}
          <div
            className="rounded-b-2xl bg-white px-8 py-8 shadow-xl"
            style={{ border: "1px solid #E0EAE7", borderTop: "none" }}
          >
            {showForgot ? (
              <ForgotPasswordPanel onBack={() => setShowForgot(false)} />
            ) : (
              <>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                    <FormField
                      control={form.control}
                      name="Mobile"
                      render={({ field }) => (
                        <FormItem>
                          <label className="block text-sm font-bold mb-1.5" style={{ color: TEXT, fontFamily: FONT }}>
                            رقم الجوال
                          </label>
                          <FormControl>
                            <Input
                              placeholder="أدخل رقم الجوال"
                              {...field}
                              data-testid="input-mobile"
                              className="h-12 text-base rounded-xl"
                              style={{ border: "1.5px solid #E0EAE7", fontFamily: FONT, color: TEXT, direction: "rtl" }}
                            />
                          </FormControl>
                          <FormMessage className="text-xs mt-1" style={{ fontFamily: FONT }} />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="Password"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="text-sm font-bold" style={{ color: TEXT, fontFamily: FONT }}>
                              كلمة المرور
                            </label>
                            <button
                              type="button"
                              onClick={() => setShowForgot(true)}
                              className="text-xs font-bold flex items-center gap-1"
                              style={{ color: GREEN, background: "none", border: "none", cursor: "pointer", fontFamily: FONT }}
                            >
                              <KeyRound className="h-3 w-3" />
                              نسيت كلمة المرور؟
                            </button>
                          </div>
                          <FormControl>
                            <div style={{ position: "relative" }}>
                              <Input
                                type={showPassword ? "text" : "password"}
                                placeholder="أدخل كلمة المرور"
                                {...field}
                                data-testid="input-password"
                                className="h-12 text-base rounded-xl"
                                style={{ border: "1.5px solid #E0EAE7", fontFamily: FONT, color: TEXT, paddingLeft: "40px" }}
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((s) => !s)}
                                tabIndex={-1}
                                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                                style={{
                                  position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
                                  background: "none", border: "none", cursor: "pointer",
                                  color: "#aaa", padding: 0, display: "flex", alignItems: "center",
                                }}
                              >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                            </div>
                          </FormControl>
                          <FormMessage className="text-xs mt-1" style={{ fontFamily: FONT }} />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="submit"
                      className="w-full h-12 mt-2 text-base font-bold rounded-xl"
                      style={{ background: GREEN, color: "#fff", fontFamily: FONT, border: "none" }}
                      disabled={loginMutation.isPending}
                      data-testid="button-submit-login"
                    >
                      {loginMutation.isPending
                        ? <Loader2 className="h-5 w-5 animate-spin" />
                        : "تسجيل الدخول"
                      }
                    </Button>
                  </form>
                </Form>

                {/* About Us */}
                <button
                  onClick={() => setShowAbout(true)}
                  className="mt-5 w-full flex items-center justify-center gap-2 text-sm font-bold py-2.5 rounded-xl"
                  style={{ color: GREEN, background: "#E8F4F0", border: `1px solid #A3CCBF`, fontFamily: FONT, cursor: "pointer" }}
                >
                  <Eye className="h-4 w-4" />
                  من نحن
                </button>

                <p className="mt-4 text-center text-xs" style={{ color: "#999", fontFamily: FONT }}>
                  مخصص للمسؤولين المعتمدين فقط
                </p>
              </>
            )}
          </div>

        </div>
      </div>
    </>
  );
}
