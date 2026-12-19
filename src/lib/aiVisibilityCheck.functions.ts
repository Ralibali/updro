import { createServerFn } from "@tanstack/react-start";

/** Admin-only: runs one AI visibility measurement. Returns the result or { error, status }. */
export const aiVisibilityCheck = createServerFn({ method: "POST" })
  .validator((input: { workspaceId: string; prompt: string }) => input)
  .handler(async ({ data }) => {
    const { runAiVisibilityCheck } = await import("./aiVisibilityCheck.server");
    return runAiVisibilityCheck(data && typeof data === "object" ? data : null);
  });
