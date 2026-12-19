import { createServerFn } from "@tanstack/react-start";
import type { SuggestRequest } from "./suggestArticleTopics.server";

/** Admin-only: proposes article topics. Returns { topics } or { error, status }. */
export const suggestArticleTopics = createServerFn({ method: "POST" })
  .validator((input: SuggestRequest) => {
    const body = input && typeof input === "object" ? input : {};
    return {
      count: typeof body.count === "number" ? body.count : undefined,
      focus: typeof body.focus === "string" ? body.focus.slice(0, 500) : undefined,
      excludeSlugs: Array.isArray(body.excludeSlugs) ? body.excludeSlugs.filter((slug): slug is string => typeof slug === "string").slice(0, 500) : undefined,
    };
  })
  .handler(async ({ data }) => {
    const { suggestArticleTopicsOnServer } = await import("./suggestArticleTopics.server");
    return suggestArticleTopicsOnServer(data);
  });
