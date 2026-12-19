import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminOffers from "@/pages/admin/AdminOffers";

export const Route = createFileRoute("/admin/offerter")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminOffers />
    </ProtectedRoute>
  ),
});
