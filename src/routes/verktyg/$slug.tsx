import { createFileRoute } from "@tanstack/react-router";
import ToolPage from "@/components/seo/ToolPage";

export const Route = createFileRoute("/verktyg/$slug")({
  component: ToolPage,
});
