import { supabase } from "@/integrations/supabase/client";
import { escolherPapel, type EstadoConta, type Papel } from "@/lib/papeis";

export type Conta = {
  userId: string;
  email: string;
  nome: string;
  telefone: string | null;
  estado: EstadoConta;
  papel: Papel | null;
};

// Lê a sessão, o perfil e as permissões do utilizador atual. Devolve null sem sessão.
export async function carregarConta(): Promise<Conta | null> {
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const [perfil, roles] = await Promise.all([
    supabase.from("profiles").select("nome_completo, email, telefone, estado").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
  ]);
  const estado: EstadoConta = perfil.data?.estado ?? "pendente";
  return {
    userId: user.id,
    email: user.email ?? perfil.data?.email ?? "",
    nome: perfil.data?.nome_completo ?? "",
    telefone: perfil.data?.telefone ?? null,
    estado,
    papel: escolherPapel(estado, (roles.data ?? []).map((r) => r.role)),
  };
}
