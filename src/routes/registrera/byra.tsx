import { createFileRoute } from "@tanstack/react-router";
import RegisterSupplierPage from "@/pages/RegisterSupplierPage";

export const Route = createFileRoute("/registrera/byra")({
  component: RegisterSupplierPage,
});
