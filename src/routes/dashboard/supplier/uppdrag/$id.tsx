import { createFileRoute } from "@tanstack/react-router";
import ProjectUnlock from "@/pages/supplier/ProjectUnlock";

export const Route = createFileRoute("/dashboard/supplier/uppdrag/$id")({
  component: ProjectUnlock,
});
