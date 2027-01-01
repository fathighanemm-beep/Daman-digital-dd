/**
 * Unified Auth — Admin Dashboard
 *
 * Single source of truth for token storage and authenticated API calls.
 * The short-lived access token is readable by the client. The refresh token is
 * held only in a Secure, HttpOnly, SameSite cookie issued by the API.
 * Also writes legacy key (yd_admin_token) so existing dashboard.tsx helpers
 * that haven't been migrated yet keep working.
 */

const ACCESS_KEY       = "yd_access_token";
const LEGACY_REFRESH_KEY = "yd_refresh_token";
const USER_KEY         = "yd_user";
const LEGACY_TOKEN_KEY = "yd_admin_token";

// ── Token read / write ────────────────────────────────────────────────────────

export function getAccessToken(): string {
  return (
    localStorage.getItem(ACCESS_KEY) ??
    localStorage.getItem(LEGACY_TOKEN_KEY) ??
    ""
  );
}

export function getRefreshToken(): string {
  return "";
}

export function getUser<T = Record<string, unknown>>(): T | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function setTokens(
  access: string,
  _refresh: string,
  user: object,
): void {
  localStorage.setItem(ACCESS_KEY, access);
  localStorage.removeItem(LEGACY_REFRESH_KEY);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  // Mirror to legacy key so unmigrated code paths keep working
  localStorage.setItem(LEGACY_TOKEN_KEY, access);
}

export function clearTokens(): void {
  [
    ACCESS_KEY, LEGACY_REFRESH_KEY, USER_KEY,
    LEGACY_TOKEN_KEY,
    "yd_admin_needs_reset",
  ].forEach((k) => localStorage.removeItem(k));
}

export function isAuthenticated(): boolean {
  return !!getAccessToken();
}

// ── Token rotation ────────────────────────────────────────────────────────────

let _refreshing: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  try {
    const res = await fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    if (!res.ok) { clearTokens(); return false; }

    const data = (await res.json()) as {
      token?: string;
    };

    if (!data.token) { clearTokens(); return false; }

    localStorage.setItem(ACCESS_KEY, data.token);
    localStorage.setItem(LEGACY_TOKEN_KEY, data.token);
    return true;
  } catch {
    clearTokens();
    return false;
  }
}

// ── apiFetch ─────────────────────────────────────────────────────────────────

export async function apiFetch(
  url: string,
  opts: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(opts.headers as HeadersInit | undefined);

  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(url, { ...opts, credentials: "include", headers });

  if (res.status !== 401) return res;

  if (!_refreshing) {
    _refreshing = tryRefresh().finally(() => { _refreshing = null; });
  }
  const refreshed = await _refreshing;
  if (!refreshed) return res;

  const newToken = getAccessToken();
  if (newToken) headers.set("Authorization", `Bearer ${newToken}`);
  return fetch(url, { ...opts, credentials: "include", headers });
}

// ── useAuth React hook ────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from "react";

interface AuthUser {
  id:          string;
  FullName:    string;
  Mobile:      string;
  Email:       string | null;
  AccountType: string;
  Status:      string;
}

export function useAuth() {
  const [user,    setUser]    = useState<AuthUser | null>(() => getUser<AuthUser>());
  const [loading, setLoading] = useState(!getAccessToken());
  const [ready,   setReady]   = useState(!!getAccessToken());

  useEffect(() => {
    async function init() {
      const token = getAccessToken();
      if (!token) { setReady(true); setLoading(false); return; }

      const res = await apiFetch("/api/auth/me");
      if (res.ok) {
        const data = (await res.json()) as { user?: AuthUser };
        if (data.user) setUser(data.user);
        setReady(true);
      } else {
        clearTokens();
        setUser(null);
        setReady(true);
      }
      setLoading(false);
    }
    void init();
  }, []);

  const logout = useCallback(async (redirectTo = "/login") => {
    fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }).catch(() => {/* ignore */});
    clearTokens();
    setUser(null);
    window.location.href = redirectTo;
  }, []);

  return { user, loading, ready, logout, apiFetch, isAuthenticated };
}
