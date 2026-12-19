import { createFileRoute } from "@tanstack/react-router";
import CityOrAgencyRoute from "@/pages/seo/CityOrAgencyRoute";

// Not an auth guard: the component chooses between a city page and an agency page.
export const Route = createFileRoute("/byraer/$stad/")({
  component: () => <CityOrAgencyRoute />,
});
