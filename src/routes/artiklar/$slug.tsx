import { createFileRoute } from "@tanstack/react-router";
import ArticlePage from "@/components/seo/ArticlePage";

export const Route = createFileRoute("/artiklar/$slug")({
  component: ArticlePage,
});
