import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import BuyerLayout from "@/components/BuyerLayout";

// The layout renders the child pages through ChatDraftsOutlet, so the guard covers all of them.
export const Route = createFileRoute("/dashboard/buyer")({
  component: () => (
    <ProtectedRoute role="buyer">
      <BuyerLayout />
    </ProtectedRoute>
  ),
});
