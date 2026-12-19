import { createFileRoute } from "@tanstack/react-router";
import EditorialPolicyPage from "@/pages/EditorialPolicyPage";

export const Route = createFileRoute("/redaktionell-policy")({
  component: EditorialPolicyPage,
});
