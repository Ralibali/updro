import { createFileRoute } from "@tanstack/react-router";
import SupplierLandingPage from "@/pages/SupplierLandingPage";

export const Route = createFileRoute("/for-byraer/")({
  component: SupplierLandingPage,
});
