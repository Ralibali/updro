import { CATEGORY_VALUES as CATEGORIES } from '../_shared/categories.ts';
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.99.0";
import { existingAccountMessage, signupAuthErrorMessage } from "./auth-errors.ts";
import { isMissingFunction, provisionSupplierLegacy, type Benefits } from "./legacy-supplier.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};



type SignUpBody = {
  email?: string;
  password?: string;
  role?: string;
  full_name?: string;
  company_name?: string;
  city?: string;
  phone?: string;
  categories?: string[];
  org_number?: string;
  campaign_code?: string;
  referral_code?: string;
  captcha_token?: string;
};

function cleanText(value: unknown, max = 160) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Användarfel returneras med 200 + { error } så att supabase-js inte kastar ett
// generiskt "non-2xx"-fel – klienten läser meddelandet direkt ur svaret.
function userError(message: string) {
  return json({ error: message });
}

function slugify(input: string, suffix: string) {
  const slug = input
    .toLowerCase()
    .replace(/[^a-z0-9åäö]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 72);
  return `${slug || "byra"}-${suffix}`;
}

// Deterministisk värvningskod per användare (8 hextecken från SHA-256).
async function referralCodeFor(userId: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${userId}-updro-ref`));
  return Array.from(new Uint8Array(digest))
    .slice(0, 4)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

const normalizeCode = (value: unknown) =>
  typeof value === "string"
    ? value
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 32)
    : "";

const safeOrigin = (rawOrigin: string | null) => {
  if (!rawOrigin) return "https://updro.se";
  if (rawOrigin === "https://updro.se" || rawOrigin === "https://www.updro.se") return rawOrigin;
  if (/^http:\/\/localhost:\d+$/.test(rawOrigin)) return rawOrigin;
  if (/^https:\/\/[a-z0-9-]+\.lovable\.app$/i.test(rawOrigin)) return rawOrigin;
  return "https://updro.se";
};

const clientIp = (request: Request) =>
  request.headers.get("cf-connecting-ip") ||
  request.headers.get("x-real-ip") ||
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
  "unknown";

async function hashIp(ip: string) {
  try {
    const salt = Deno.env.get("RATE_LIMIT_SALT") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "updro";
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${ip}`));
    return Array.from(new Uint8Array(digest))
      .slice(0, 12)
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return "unknown";
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Metoden stöds inte." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error("create-account missing backend secrets");
    return json({ error: "Registreringen är inte korrekt konfigurerad just nu." }, 500);
  }

  try {
    const body = (await req.json().catch(() => ({}))) as SignUpBody;
    const email = cleanText(body.email, 254).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    const role = body.role;
    const fullName = cleanText(body.full_name, 120);
    const companyName = cleanText(body.company_name, 160);
    const city = cleanText(body.city, 80);
    const phone = cleanText(body.phone, 40);
    const orgNumber = cleanText(body.org_number, 32);
    const categories = Array.isArray(body.categories)
      ? body.categories.filter((category) => typeof category === "string" && CATEGORIES.has(category)).slice(0, 10)
      : [];

    if (!/^\S+@\S+\.\S+$/.test(email)) return userError("Ange en giltig e-postadress.");
    if (password.length < 8) return userError("Lösenordet måste vara minst åtta tecken.");
    if (role !== "buyer" && role !== "supplier") return userError("Ogiltig kontotyp.");
    if (fullName.length < 2) return userError("Ange ditt namn.");
    if (role === "supplier" && companyName.length < 2) return userError("Ange byrånamn.");
    if (role === "supplier" && categories.length === 0) return userError("Välj minst en kategori.");

    const publicClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
    const adminClient = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });

    const ipHash = await hashIp(clientIp(req));
    const { data: allowed, error: rateError } = await adminClient.rpc("consume_edge_rate_limit", {
      p_key: `create-account:${ipHash}`,
      p_limit: 6,
      p_window_seconds: 3600,
    });
    if (rateError) throw rateError;
    if (!allowed) return userError("För många registreringsförsök. Försök igen senare.");

    const origin = safeOrigin(req.headers.get("origin"));
    const emailRedirectTo = `${origin}/logga-in?confirmed=true`;

    const { data: authData, error: authError } = await publicClient.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo,
        // Only sent when the app has CAPTCHA on; Supabase checks it when Auth has it on.
        ...(typeof body.captcha_token === "string" && body.captcha_token
          ? { captchaToken: body.captcha_token.slice(0, 4096) }
          : {}),
        data: {
          role,
          full_name: fullName,
          company_name: companyName || null,
        },
      },
    });

    if (authError) {
      console.error("create-account auth error", {
        code: authError.code,
        name: authError.name,
        status: authError.status,
      });
      return userError(signupAuthErrorMessage(authError));
    }

    const user = authData.user;
    if (!user?.id) return json({ error: "Kunde inte skapa konto." }, 500);

    // Auth may return an obfuscated user for an existing confirmed account.
    // It is not a newly created user: never insert profiles or run cleanup for it.
    if (Array.isArray(user.identities) && user.identities.length === 0) {
      return userError(existingAccountMessage);
    }

    let benefits: Benefits = { campaign: null, campaignInvalid: false, referralApplied: false };
    if (role === "supplier") {
      const args = {
        p_id: user.id, p_email: email, p_full_name: fullName, p_company: companyName,
        p_city: city || null, p_phone: phone || null, p_org_number: orgNumber || null,
        p_slug: slugify(companyName, user.id.slice(0, 6)), p_categories: categories,
        p_own_referral: await referralCodeFor(user.id),
        p_campaign: normalizeCode(body.campaign_code) || null,
        p_referral: normalizeCode(body.referral_code) || null,
      };
      let result = await adminClient.rpc("register_supplier_account", args);
      // A transport failure may arrive after the transaction committed. The receipt makes replay safe.
      if (result.error && !result.error.code) result = await adminClient.rpc("register_supplier_account", args);
      if (result.error && isMissingFunction(result.error)) {
        // The account-benefit migrations are not applied yet: keep today's provisioning.
        console.warn("create-account: register_supplier_account missing, using legacy provisioning");
        const legacy = await provisionSupplierLegacy(adminClient, args);
        if ("failure" in legacy) {
          if (legacy.failure === "existing") return userError(existingAccountMessage);
          return userError(legacy.failure === "profile" ? "Kunde inte skapa profil. Försök igen." : "Kunde inte skapa byråprofil. Försök igen.");
        }
        benefits = legacy.benefits;
      } else if (result.error) {
        console.error("create-account supplier provisioning failed", result.error.code);
        if (result.error.code === "23505") return userError(existingAccountMessage);
        if (/^[0-9A-Z]{5}$/.test(result.error.code ?? "")) await adminClient.auth.admin.deleteUser(user.id);
        return userError("Kunde inte skapa byråprofil. Försök igen.");
      } else {
        benefits = result.data;
      }
    } else {
      const { error } = await adminClient.from("profiles").insert({
        id: user.id, role, full_name: fullName, email, company_name: companyName || null,
        city: city || null, phone: phone || null,
      });
      if (error) {
        if (error.code !== "23505") await adminClient.auth.admin.deleteUser(user.id);
        return userError(error.code === "23505" ? existingAccountMessage : "Kunde inte skapa profil. Försök igen.");
      }
    }

    // Guest assignments are deliberately claimed after the first verified login,
    // never during unverified registration.
    return json({
      userId: user.id,
      session: authData.session,
      needsEmailConfirmation: !authData.session,
      ...benefits,
    });
  } catch (error) {
    console.error("create-account error", error);
    return json({ error: "Något gick fel vid registrering." }, 500);
  }
});
