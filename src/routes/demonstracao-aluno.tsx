import { createFileRoute, redirect } from "@tanstack/react-router";

// O teste terminou: ligações antigas voltam à entrada normal dos alunos.
export const Route = createFileRoute("/demonstracao-aluno")({
  beforeLoad: () => {
    throw redirect({ to: "/auth", search: {}, replace: true, statusCode: 301 });
  },
});
