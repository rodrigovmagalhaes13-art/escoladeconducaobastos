import { createFileRoute, redirect } from "@tanstack/react-router";

// A marcação passou a ser feita dentro da Área de Aluno.
export const Route = createFileRoute("/marcar/")({
  beforeLoad: () => {
    throw redirect({ to: "/auth" });
  },
});
