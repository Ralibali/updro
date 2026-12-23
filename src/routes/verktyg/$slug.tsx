import { createFileRoute, notFound } from "@tanstack/react-router";
import ToolPage from "@/components/seo/ToolPage";

export const Route = createFileRoute("/verktyg/$slug")({
  loader: async ({ params }) => {
    const { findTool } = await import("@/lib/seoTools");
    if (!findTool(params.slug)) throw notFound();
  },
  component: ToolPage,
});
