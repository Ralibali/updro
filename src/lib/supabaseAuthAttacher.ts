import { createMiddleware } from "@tanstack/react-start";

/**
 * Sends the signed-in user's access token with every server-function call, the way
 * supabase.functions.invoke did. The client is imported inside the handler so that
 * nothing is constructed at module scope on the server.
 */
export const attachSupabaseAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  if (typeof window === "undefined") return next();
  const { supabase } = await import("@/integrations/supabase/client");
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return next(token ? { headers: { Authorization: `Bearer ${token}` } } : {});
});
