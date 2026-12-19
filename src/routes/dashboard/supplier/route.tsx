import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import SupplierLayout from "@/components/SupplierLayout";

// The layout renders the child pages through ChatDraftsOutlet, so the guard covers all of them.
export const Route = createFileRoute("/dashboard/supplier")({
  component: () => (
    <ProtectedRoute role="supplier">
      <SupplierLayout />
    </ProtectedRoute>
  ),
});
