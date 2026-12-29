// Tipos de utilizador e para onde cada um é encaminhado depois de entrar.
export type Papel = "admin" | "instrutor" | "aluno";
export type EstadoConta = "pendente" | "aprovada" | "recusada";

// Uma conta que a secretaria ainda não validou não tem acesso a nenhuma área.
export function escolherPapel(
  estado: EstadoConta | null | undefined,
  roles: readonly string[],
): Papel | null {
  if (estado !== "aprovada") return null;
  if (roles.includes("admin")) return "admin";
  if (roles.includes("instrutor")) return "instrutor";
  if (roles.includes("aluno")) return "aluno";
  return null;
}

export function destinoPorPapel(papel: Papel | null) {
  if (papel === "admin") return "/admin" as const;
  if (papel === "instrutor") return "/instrutor" as const;
  if (papel === "aluno") return "/aluno" as const;
  return "/pendente" as const;
}

// Uma entrada nunca abre automaticamente o painel da outra área.
export function destinoDaEntrada(papel: Papel | null, escola: boolean) {
  if (!papel) return "/pendente" as const;
  if (escola ? papel === "aluno" : papel !== "aluno") return null;
  return destinoPorPapel(papel);
}
