import { createFileRoute, redirect } from "@tanstack/react-router";
import ProjectWizard from "@/pages/ProjectWizard";

export const Route = createFileRoute("/publicera/$kategori")({
  // A mistyped service still leads to the form, but on its one real address.
  loader: async ({ params, location }) => {
    const { resolveCategory } = await import("@/lib/constants");
    if (!resolveCategory(params.kategori)) {
      throw redirect({ to: "/publicera", search: location.search as never, hash: location.hash, replace: true, statusCode: 301 });
    }
  },
  component: ProjectWizard,
});
