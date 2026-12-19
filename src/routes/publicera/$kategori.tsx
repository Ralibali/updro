import { createFileRoute } from "@tanstack/react-router";
import ProjectWizard from "@/pages/ProjectWizard";

export const Route = createFileRoute("/publicera/$kategori")({
  component: ProjectWizard,
});
