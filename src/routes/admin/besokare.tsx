import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminVisitors from "@/pages/admin/AdminVisitors";

export const Route = createFileRoute("/admin/besokare")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminVisitors />
    </ProtectedRoute>
  ),
});
