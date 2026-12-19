import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminMarketplaceHealth from "@/pages/admin/AdminMarketplaceHealth";

export const Route = createFileRoute("/admin/marketplace-health")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminMarketplaceHealth />
    </ProtectedRoute>
  ),
});
