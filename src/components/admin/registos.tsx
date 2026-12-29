import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatDataHora } from "@/lib/booking";
import { Cartao, Titulo, Vazio, rotulo } from "@/components/ui-bastos";

const ACAO: Record<string, string> = { INSERT: "Criou", UPDATE: "Alterou", DELETE: "Apagou" };
const ENTIDADE: Record<string, string> = {
  alunos: "ficha de aluno", instrutores: "instrutor", aulas: "aula", exames: "exame", user_roles: "permissão",
  profiles: "conta", horarios_teoricos: "horário teórico", avisos: "aviso",
};

export function Registos() {
  const { data: registos = [], isLoading } = useQuery({
    queryKey: ["admin-registos"],
    queryFn: async () => {
      const linhas = (await supabase.from("registos_admin").select("*").order("created_at", { ascending: false }).limit(150)).data ?? [];
      const ids = [...new Set(linhas.map((l) => l.autor_id).filter((x): x is string => !!x))];
      const nomes = new Map(((await supabase.from("profiles").select("id, nome_completo, email").in("id", ids)).data ?? []).map((p) => [p.id, p.nome_completo || p.email || "—"]));
      return linhas.map((l) => ({ ...l, autor: (l.autor_id && nomes.get(l.autor_id)) || "—" }));
    },
  });
  return (
    <div>
      <Titulo titulo="Registo de alterações" sub="As últimas 150 alterações feitas pela administração." />
      <Cartao>
        {isLoading ? <p className="text-sm text-muted-foreground">A carregar…</p> : registos.length === 0 ? <Vazio>Ainda não há alterações registadas.</Vazio> : (
          <ul className="divide-y divide-border">
            {registos.map((r) => (
              <li key={r.id} className="py-2.5 text-sm">
                <span className="font-bold">{r.autor}</span> · {ACAO[r.acao] ?? r.acao} {ENTIDADE[r.entidade] ?? r.entidade}
                {Array.isArray(r.campos) && r.campos.length > 0 && <span className="text-muted-foreground"> ({r.campos.join(", ")})</span>}
                <div className={rotulo}>{formatDataHora(r.created_at)}</div>
              </li>
            ))}
          </ul>
        )}
      </Cartao>
    </div>
  );
}
