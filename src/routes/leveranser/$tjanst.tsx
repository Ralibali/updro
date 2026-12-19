import { createFileRoute } from "@tanstack/react-router";
import ServicePage from "@/pages/seo/ServicePage";

export const Route = createFileRoute("/leveranser/$tjanst")({
  component: ServicePage,
});
