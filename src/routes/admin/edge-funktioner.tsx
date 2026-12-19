import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminFunctionLogs from "@/pages/admin/AdminFunctionLogs";

export const Route = createFileRoute("/admin/edge-funktioner")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminFunctionLogs />
    </ProtectedRoute>
  ),
});
