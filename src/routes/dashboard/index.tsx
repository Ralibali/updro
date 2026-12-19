import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardRedirect from "@/components/DashboardRedirect";

export const Route = createFileRoute("/dashboard/")({
  component: () => (
    <ProtectedRoute>
      <DashboardRedirect />
    </ProtectedRoute>
  ),
});
