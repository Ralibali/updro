// Server-only part of the AI visibility measurement (moved from the ai-visibility-check edge function).
import { requireAdmin } from "./adminAccess.server";

export interface VisibilityCheckResult {
  answer: string;
  citations: string[];
  model: string;
  checkedAt: string;
}
export type VisibilityCheckResponse = VisibilityCheckResult | { error: string; status: number };

export async function runAiVisibilityCheck(input: { workspaceId?: unknown; prompt?: unknown } | null): Promise<VisibilityCheckResponse> {
  const access = await requireAdmin();
  if (!access.ok) return { error: access.error, status: access.status };
  const { userClient, service: admin } = access;
  const key = process.env["PERPLEXITY_API_KEY"];
  if (!key || process.env["AI_VISIBILITY_ENABLED"] !== "true") return { error: "Automatisk mätning är inte aktiverad.", status: 503 };
  if (!input || typeof input !== "object" || Array.isArray(input)) return { error: "Ogiltig begäran.", status: 400 };
  const { data: project } = await userClient.from("ai_visibility_workspaces").select("*").eq("id", input.workspaceId).maybeSingle();
  const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";
  if (!project || !prompt || prompt.length > 500 || !String(project.workspace.questions).split("\n").map((s: string) => s.trim()).slice(0, 30).includes(prompt)) {
    return { error: "Spara arbetsytan och välj en av de första 30 frågorna.", status: 400 };
  }
  // Reserve before spending. One attempt per question/day, also across concurrent requests.
  const { data: check, error: reserveError } = await admin.from("ai_visibility_checks").insert({ workspace_id: project.id, prompt }).select("id").single();
  if (reserveError || !check) {
    const duplicate = reserveError?.code === "23505";
    return { error: duplicate ? "Frågan har redan körts eller påbörjats idag." : "Kunde inte reservera mätningen.", status: duplicate ? 409 : 500 };
  }
  try {
    const response = await fetch("https://api.perplexity.ai/v1/sonar", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({ model: "sonar", max_tokens: 1200, messages: [{ role: "user", content: prompt }] }),
    });
    if (!response.ok) throw new Error("Provider failed");
    const body = (await response.json()) as { choices?: Array<{ message?: { content?: unknown } }>; citations?: unknown; model?: unknown };
    const answer = body.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) throw new Error("Empty answer");
    const result: VisibilityCheckResult = {
      answer: answer.slice(0, 20000),
      citations: (Array.isArray(body.citations) ? body.citations : []).filter((s: unknown): s is string => typeof s === "string" && s.startsWith("https://")).slice(0, 30),
      model: String(body.model ?? "sonar"),
      checkedAt: new Date().toISOString(),
    };
    const { error } = await admin.from("ai_visibility_checks").update({ status: "complete", result }).eq("id", check.id);
    if (error) throw error;
    return result;
  } catch {
    await admin.from("ai_visibility_checks").update({ status: "failed" }).eq("id", check.id);
    return { error: "Mätningen misslyckades. Inget nollresultat har registrerats. Försök nästa dag.", status: 502 };
  }
}
