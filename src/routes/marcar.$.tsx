import { createFileRoute, redirect } from "@tanstack/react-router";

// Endereços antigos de marcação (teórica, prática, minhas, cancelar).
export const Route = createFileRoute("/marcar/$")({
  beforeLoad: () => {
    throw redirect({ to: "/auth" });
  },
});
