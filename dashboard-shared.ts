import { apiFetch } from "@/lib/auth";

export { GREEN, GOLD, LIGHT_GOLD, BG, TEXT, FONT } from "@workspace/design-system";

export const LOGO_SRC = `${import.meta.env.BASE_URL}logo.png`;

export const ORG_TYPE_AR: Record<string, string> = {
  Store:            "متجر",
  Platform:         "منصة",
  Shipping:         "شحن",
  ShippingCompany:  "شركة شحن",
  Delivery:         "توصيل",
  DeliveryCompany:  "شركة توصيل",
  ServiceProvider:  "مزود خدمة",
  TrainingCenter:   "مركز تدريب",
};

// ── Auth helpers — delegated to unified lib/auth.ts ─────────────────────────
// apiFetch (imported above) handles Bearer token + silent 401→refresh rotation.
export function authedFetch(url: string, opts: RequestInit = {}) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((opts.headers as Record<string, string>) ?? {}),
  };
  return apiFetch(url, { ...opts, headers }).then(async (r) => {
    const data = await r.json();
    if (!r.ok) throw data;
    return data;
  });
}

