import { createFileRoute } from "@tanstack/react-router";
import MetodPage from "@/pages/MetodPage";

export const Route = createFileRoute("/metod")({
  component: MetodPage,
});
