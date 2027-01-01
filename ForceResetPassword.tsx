import React, { useState } from "react";
import { useLocation } from "wouter";
import { Loader2, Lock, ShieldCheck, Eye, EyeOff } from "lucide-react";

const GREEN = "#0D5C46";
const GOLD  = "#C89D3D";
const BG    = "#FDFCF8";
const FONT  = "'Cairo', sans-serif";

function getToken() { return localStorage.getItem("yd_admin_token") ?? ""; }

// ── Reusable password field with show/hide toggle ──────────────────────────────
function PasswordInput({
  value, onChange, placeholder, autoComplete, hasError,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  hasError?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        style={{
          width: "100%", padding: "11px 44px 11px 14px", borderRadius: 10,
          border: `1.5px solid ${hasError ? "#e53e3e" : "#E0EAE7"}`,
          fontSize: 15, fontFamily: FONT, color: "#1A1A1A",
          background: "#FAFAFA", outline: "none", boxSizing: "border-box",
        }}
        onFocus={(e) => { e.target.style.borderColor = GREEN; }}
        onBlur={(e) => { e.target.style.borderColor = hasError ? "#e53e3e" : "#E0EAE7"; }}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        tabIndex={-1}
        aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
        style={{
          position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
          background: "none", border: "none", cursor: "pointer",
          color: "#aaa", padding: 0, display: "flex", alignItems: "center",
        }}
      >
        {show ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}

export default function ForceResetPassword() {
  const [, setLocation] = useLocation();
  const [newPass, setNewPass]     = useState("");
  const [confirm, setConfirm]     = useState("");
  const [error, setError]         = useState("");
  const [loading, setLoading]     = useState(false);
  const [done, setDone]           = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (newPass.length < 8) {
      setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل.");
      return;
    }
    if (newPass !== confirm) {
      setError("كلمة المرور وتأكيدها غير متطابقتين.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/force-reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ NewPassword: newPass, ConfirmPassword: confirm }),
      });
      const data = await res.json() as { message?: string; token?: string; refreshToken?: string };

      if (!res.ok) {
        setError(data.message ?? "حدث خطأ. يرجى المحاولة مرة أخرى.");
        return;
      }

      // Server revoked all prior sessions and issued a fresh pair — adopt it so
      // this device stays logged in after the reset.
      if (data.token && data.refreshToken) {
        localStorage.setItem("yd_access_token", data.token);
        localStorage.setItem("yd_refresh_token", data.refreshToken);
        localStorage.setItem("yd_admin_token", data.token);
      }
      localStorage.removeItem("yd_admin_needs_reset");
      setDone(true);
      setTimeout(() => setLocation("/dashboard"), 1800);
    } catch {
      setError("تعذر الاتصال بالخادم. يرجى المحاولة مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-[100dvh] flex items-center justify-center p-4"
      style={{ background: BG, fontFamily: FONT, direction: "rtl" }}
    >
      <div className="w-full max-w-sm">

        {/* Header */}
        <div
          className="rounded-t-2xl px-8 pt-10 pb-8 text-center"
          style={{ background: `linear-gradient(160deg, #0a3d2e 0%, ${GREEN} 100%)` }}
        >
          <div
            style={{
              width: 64, height: 64, borderRadius: "50%",
              background: "rgba(200,157,61,0.2)",
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 16px",
            }}
          >
            <Lock size={28} color={GOLD} />
          </div>
          <h1 style={{ color: "#fff", fontSize: 22, fontWeight: 900, margin: 0 }}>
            تعيين كلمة مرور جديدة
          </h1>
          <p style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, marginTop: 8 }}>
            لأمان حسابك، يجب تغيير كلمة المرور المؤقتة قبل المتابعة
          </p>
        </div>

        {/* Card */}
        <div
          className="rounded-b-2xl bg-white px-8 py-8 shadow-xl"
          style={{ border: "1px solid #E0EAE7", borderTop: "none" }}
        >
          {done ? (
            <div style={{ textAlign: "center", padding: "16px 0" }}>
              <div style={{
                width: 64, height: 64, borderRadius: "50%",
                background: "#EDFAF3", display: "flex",
                alignItems: "center", justifyContent: "center", margin: "0 auto 16px",
              }}>
                <ShieldCheck size={30} color={GREEN} />
              </div>
              <h2 style={{ color: GREEN, fontWeight: 900, fontSize: 18, marginBottom: 8 }}>
                تم تغيير كلمة المرور بنجاح
              </h2>
              <p style={{ color: "#666", fontSize: 13 }}>
                جارٍ التحويل إلى لوحة الإدارة…
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Warning banner */}
              <div style={{
                background: "#FFFBEB", border: "1px solid #F0D080",
                borderRadius: 10, padding: "10px 14px",
                display: "flex", gap: 10, alignItems: "flex-start",
              }}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>⚠️</span>
                <p style={{ color: "#92400E", fontSize: 12, margin: 0, lineHeight: 1.6 }}>
                  تم تسجيل دخولك بكلمة مرور مؤقتة. يجب تعيين كلمة مرور خاصة بك لمواصلة الاستخدام.
                </p>
              </div>

              {/* New Password */}
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#333", marginBottom: 6 }}>
                  كلمة المرور الجديدة
                </label>
                <PasswordInput
                  value={newPass}
                  onChange={setNewPass}
                  placeholder="8 أحرف على الأقل"
                  autoComplete="new-password"
                  hasError={!!error}
                />
              </div>

              {/* Confirm Password */}
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#333", marginBottom: 6 }}>
                  تأكيد كلمة المرور
                </label>
                <PasswordInput
                  value={confirm}
                  onChange={setConfirm}
                  placeholder="أعد كتابة كلمة المرور"
                  autoComplete="new-password"
                  hasError={!!error}
                />
              </div>

              {/* Error */}
              {error && (
                <div style={{
                  background: "#FEF2F2", border: "1px solid #FECACA",
                  borderRadius: 8, padding: "10px 14px",
                  color: "#DC2626", fontSize: 13,
                  display: "flex", alignItems: "center", gap: 8,
                }}>
                  <span>⚠️</span> {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%", padding: "13px 0",
                  background: loading ? "#5a9982" : GREEN,
                  color: "#fff", border: "none", borderRadius: 10,
                  fontSize: 15, fontWeight: 700, fontFamily: FONT,
                  cursor: loading ? "not-allowed" : "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                }}
              >
                {loading ? <><Loader2 size={18} className="animate-spin" /> جارٍ الحفظ…</> : "حفظ كلمة المرور الجديدة"}
              </button>
            </form>
          )}
        </div>

      </div>
    </div>
  );
}
