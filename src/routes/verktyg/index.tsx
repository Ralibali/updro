import { createFileRoute } from "@tanstack/react-router";
import ToolsIndex from "@/components/seo/ToolsIndex";

export const Route = createFileRoute("/verktyg/")({
  component: ToolsIndex,
});
