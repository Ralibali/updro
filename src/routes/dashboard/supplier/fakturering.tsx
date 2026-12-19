import { createFileRoute } from "@tanstack/react-router";
import BillingPage from "@/pages/supplier/BillingPage";

export const Route = createFileRoute("/dashboard/supplier/fakturering")({
  component: BillingPage,
});
