import { createFileRoute } from "@tanstack/react-router";
import ComparisonPage from "@/components/seo/ComparisonPage";

export const Route = createFileRoute("/basta-marknadsforingsbyra")({
  component: ComparisonPage,
});
