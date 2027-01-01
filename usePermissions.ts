/**
 * usePermissions — the single client-side source of truth for what the signed-in
 * staff member may see and do.
 *
 * It calls GET /api/auth/me (which returns SERVER-computed effective permissions)
 * so the UI never trusts anything baked into the JWT. All page-gating in the admin
 * dashboard flows through the `can()` helper and `permittedPages` returned here.
 */
import { useQuery } from "@tanstack/react-query";
import { authedFetch } from "@/lib/dashboard-shared";
import {
  hasPermission,
  getPermittedPages,
  type PageId,
  type ActionId,
} from "@workspace/rbac";

interface MeResponse {
  user: { userId?: string; accountType?: string } | null;
  permissions: string[];
  status: string | null;
}

export interface PermissionsState {
  /** Raw effective permission keys (with `manage` unexpanded). */
  permissions: string[];
  /** The actor's role (JWT accountType), used for rule #10 rank checks. */
  role: string;
  /** The actor's own user id, used to forbid self-targeted actions. */
  userId: string;
  /** Account status reported by the server ("Active" | "Suspended" | ...). */
  status: string | null;
  isLoading: boolean;
  isError: boolean;
  /** Did the identity lookup fail (expired / revoked session)? */
  authFailed: boolean;
  can: (page: PageId, action: ActionId) => boolean;
  permittedPages: PageId[];
}

export const AUTH_ME_QUERY_KEY = ["auth-me-permissions"] as const;

export function usePermissions(): PermissionsState {
  const { data, isLoading, isError, error } = useQuery<MeResponse>({
    queryKey: AUTH_ME_QUERY_KEY,
    queryFn: () => authedFetch("/api/auth/me"),
    retry: false,
    staleTime: 60_000,
  });

  const permissions = data?.permissions ?? [];

  return {
    permissions,
    role: data?.user?.accountType ?? "",
    userId: data?.user?.userId ?? "",
    status: data?.status ?? null,
    isLoading,
    isError,
    // authedFetch throws the parsed error body on a non-OK response; a failed
    // /auth/me after the silent refresh attempt means the session is truly gone.
    authFailed: isError && Boolean(error),
    can: (page, action) => hasPermission(permissions, page, action),
    permittedPages: getPermittedPages(permissions),
  };
}
