import { createFileRoute } from "@tanstack/react-router";
import ProjectDetail from "@/pages/buyer/ProjectDetail";

export const Route = createFileRoute("/dashboard/buyer/uppdrag/$id")({
  component: ProjectDetail,
});
