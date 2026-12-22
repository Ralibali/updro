import { createFileRoute, notFound } from "@tanstack/react-router";
import AgencyProfilePage from "@/pages/AgencyProfilePage";
import { getPublicAgency } from "@/lib/publicPages.functions";

export const Route = createFileRoute("/byra/$slug")({
  loader: async ({ params }) => {
    const result = await getPublicAgency({ data: params.slug })
      // The page then fetches the profile itself and offers a retry.
      .catch(() => ({ kind: "unavailable" as const }));
    if (result.kind === "missing") throw notFound();
    return result;
  },
  component: AgencyProfileRoute,
});

function AgencyProfileRoute() {
  const data = Route.useLoaderData();
  return <AgencyProfilePage initial={data.kind === "found" ? data.page : undefined} />;
}
