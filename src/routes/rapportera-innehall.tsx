import { createFileRoute } from "@tanstack/react-router";
import ReportContentPage from "@/pages/ReportContentPage";

export const Route = createFileRoute("/rapportera-innehall")({
  component: ReportContentPage,
});
