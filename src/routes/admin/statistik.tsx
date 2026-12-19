import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminAnalytics from "@/pages/admin/AdminAnalytics";

export const Route = createFileRoute("/admin/statistik")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminAnalytics />
    </ProtectedRoute>
  ),
});
