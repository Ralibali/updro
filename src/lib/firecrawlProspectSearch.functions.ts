import { createServerFn } from "@tanstack/react-start";
import type { ProspectSearchRequest } from "./firecrawlProspectSearch.server";

/** Admin-only prospecting search. Returns { ok: true, ... } or { ok: false, status, error }. */
export const firecrawlProspectSearch = createServerFn({ method: "POST" })
  .validator((input: ProspectSearchRequest) => input)
  .handler(async ({ data }) => {
    const { runProspectSearch } = await import("./firecrawlProspectSearch.server");
    return runProspectSearch(data && typeof data === "object" ? data : null);
  });
