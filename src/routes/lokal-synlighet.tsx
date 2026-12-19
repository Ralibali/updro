import { createFileRoute } from "@tanstack/react-router";
import LocalVisibilityPage from "@/pages/LocalVisibilityPage";

export const Route = createFileRoute("/lokal-synlighet")({
  component: LocalVisibilityPage,
});
