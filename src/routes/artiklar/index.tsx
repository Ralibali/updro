import { createFileRoute } from "@tanstack/react-router";
import ArticlesIndex from "@/components/seo/ArticlesIndex";

export const Route = createFileRoute("/artiklar/")({
  component: ArticlesIndex,
});
