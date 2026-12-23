import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { getPublicAgency } from "@/lib/publicPages.functions";
import CityOrAgencyRoute from "@/pages/seo/CityOrAgencyRoute";

// Not an auth guard: the component chooses between a city page and an agency page.
export const Route = createFileRoute("/byraer/$stad/")({
  loader: async ({ params, location }) => {
    const { getCityBySlug } = await import("@/lib/seoAgencyData");
    if (getCityBySlug(params.stad)) return;
    // Agency profiles used to live here. Any other name has no page.
    const agency = await getPublicAgency({ data: params.stad });
    if (agency.kind === "missing") throw notFound();
    throw redirect({ to: "/byra/$slug", params: { slug: params.stad }, search: location.search as never, replace: true, statusCode: 301 });
  },
  component: () => <CityOrAgencyRoute />,
});
