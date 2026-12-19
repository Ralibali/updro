import { createFileRoute } from "@tanstack/react-router";
import ComparisonsIndex from "@/components/seo/ComparisonsIndex";

export const Route = createFileRoute("/jamfor")({
  component: ComparisonsIndex,
});
