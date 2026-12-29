import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

function ok<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

// Ficha do aluno com sessão iniciada (as regras de acesso só devolvem a própria).
export function useFicha(userId: string) {
  return useQuery({
    queryKey: ["ficha", userId],
    queryFn: async () => ok(await supabase.from("alunos")
      .select("id, nome_completo, nif, email, telefone, categoria, numero_processo, instrutor_id, pode_escolher_instrutor")
      .eq("user_id", userId).maybeSingle()),
  });
}

export function useInstrutoresNomes() {
  return useQuery({
    queryKey: ["instrutores-nomes"],
    queryFn: async () => ok(await supabase.rpc("listar_instrutores_publico")) ?? [],
    staleTime: 5 * 60_000,
  });
}

export function useAulasAluno(alunoId: string | undefined) {
  return useQuery({
    queryKey: ["aulas", alunoId],
    enabled: !!alunoId,
    queryFn: async () => ok(await supabase.from("aulas")
      .select("id, tipo, data, hora, estado, instrutor_id")
      .eq("aluno_id", alunoId ?? "").order("data", { ascending: false }).order("hora", { ascending: false })) ?? [],
  });
}

export function useProgresso(alunoId: string | undefined) {
  return useQuery({
    queryKey: ["progresso", alunoId],
    enabled: !!alunoId,
    queryFn: async () => {
      const p = ok(await supabase.from("progresso_formacao").select("*").eq("aluno_id", alunoId ?? "").maybeSingle());
      return {
        teoricasRealizadas: p?.teoricas_realizadas ?? 0,
        praticasRealizadas: p?.praticas_realizadas ?? 0,
        teoricasNecessarias: p?.teoricas_necessarias ?? 0,
        praticasNecessarias: p?.praticas_necessarias ?? 0,
      };
    },
  });
}

export function useExames(alunoId: string | undefined) {
  return useQuery({
    queryKey: ["exames", alunoId],
    enabled: !!alunoId,
    queryFn: async () => ok(await supabase.from("exames").select("id, tipo, data, estado, observacoes")
      .eq("aluno_id", alunoId ?? "").order("created_at", { ascending: false })) ?? [],
  });
}

export function useNotificacoes(userId: string) {
  return useQuery({
    queryKey: ["notificacoes", userId],
    queryFn: async () => ok(await supabase.from("notificacoes").select("id, tipo, titulo, mensagem, lida, created_at")
      .eq("user_id", userId).order("created_at", { ascending: false }).limit(100)) ?? [],
    refetchInterval: 60_000,
  });
}

export function useAvisos() {
  return useQuery({
    queryKey: ["avisos"],
    queryFn: async () => ok(await supabase.from("avisos").select("id, titulo, mensagem, created_at")
      .order("created_at", { ascending: false }).limit(30)) ?? [],
  });
}
