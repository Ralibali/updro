import { createFileRoute } from "@tanstack/react-router";
import CitiesIndex from "@/components/seo/CitiesIndex";

export const Route = createFileRoute("/stader")({
  component: CitiesIndex,
});
