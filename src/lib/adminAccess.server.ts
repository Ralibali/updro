import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getRequestHeader } from "@tanstack/react-start/server";

// Tables used by the admin tools are not all in the generated types, so these clients are untyped.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Client = SupabaseClient<any, "public", any>;

export type AdminAccess =
  | { ok: true; userId: string; userClient: Client; service: Client }
  | { ok: false; status: 401 | 403 | 500; error: string };

const env = (name: string) => process.env[name] || "";

/** Confirms on the server that the caller is a signed-in administrator. */
export async function requireAdmin(): Promise<AdminAccess> {
  const url = env("SUPABASE_URL") || import.meta.env.VITE_SUPABASE_URL;
  const anonKey = env("SUPABASE_ANON_KEY") || env("SUPABASE_PUBLISHABLE_KEY") || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return { ok: false, status: 500, error: "Servern saknar konfiguration." };

  const authHeader = getRequestHeader("Authorization") ?? "";
  if (!/^Bearer\s+\S/i.test(authHeader)) return { ok: false, status: 401, error: "Logga in igen." };

  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const userClient: Client = createClient(url, anonKey, { ...options, global: { headers: { Authorization: authHeader } } });
  const { data, error } = await userClient.auth.getUser(authHeader.replace(/^Bearer\s+/i, ""));
  if (error || !data.user) return { ok: false, status: 401, error: "Logga in igen." };

  const service: Client = createClient(url, serviceKey, options);
  const { data: isAdmin, error: roleError } = await service.rpc("is_admin", { _user_id: data.user.id });
  if (roleError || isAdmin !== true) return { ok: false, status: 403, error: "Administratör krävs." };

  return { ok: true, userId: data.user.id, userClient, service };
}
