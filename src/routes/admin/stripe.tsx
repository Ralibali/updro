import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminStripeLog from "@/pages/admin/AdminStripeLog";

export const Route = createFileRoute("/admin/stripe")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminStripeLog />
    </ProtectedRoute>
  ),
});
