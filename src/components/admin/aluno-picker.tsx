import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { inputCls } from "@/components/ui-bastos";

export type AlunoOpcao = { id: string; nome_completo: string; nif: string; categoria: string; numero_processo: string | null; user_id: string | null };

// Remove caracteres que alterariam o filtro de pesquisa.
export const limparTermo = (t: string) => t.replace(/[,()%*\\]/g, " ").trim();

// Pesquisa de fichas de aluno por nome, número de aluno ou NIF.
export function AlunoPicker({ valor, onEscolher, soSemConta = false, inicial = "" }: {
  valor: AlunoOpcao | null; onEscolher: (a: AlunoOpcao | null) => void; soSemConta?: boolean; inicial?: string;
}) {
  const [termo, setTermo] = useState(inicial);
  const t = limparTermo(termo);
  const { data: opcoes = [] } = useQuery({
    queryKey: ["aluno-picker", t, soSemConta],
    enabled: !valor && t.length >= 2,
    queryFn: async () => {
      let q = supabase.from("alunos").select("id, nome_completo, nif, categoria, numero_processo, user_id")
        .or(`nome_completo.ilike.%${t}%,numero_processo.ilike.%${t}%,nif.ilike.%${t}%`).order("nome_completo").limit(8);
      if (soSemConta) q = q.is("user_id", null);
      return ((await q).data ?? []) as AlunoOpcao[];
    },
  });

  if (valor) {
    return (
      <div className="border border-primary bg-primary/5 px-3 py-2.5 text-sm grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-center">
        <span className="min-w-0 truncate"><span className="font-bold">{valor.nome_completo}</span> · NIF {valor.nif} · Cat. {valor.categoria}</span>
        <button type="button" className="text-xs text-primary underline" onClick={() => onEscolher(null)}>Alterar</button>
      </div>
    );
  }
  return (
    <div>
      <input aria-label="Pesquisar aluno" value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="Nome, n.º de aluno ou NIF" className={inputCls} />
      {t.length >= 2 && (
        <ul className="border border-t-0 border-border max-h-56 overflow-y-auto">
          {opcoes.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">Sem resultados.</li>}
          {opcoes.map((o) => (
            <li key={o.id}>
              <button type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-secondary" onClick={() => onEscolher(o)}>
                <span className="font-bold">{o.nome_completo}</span> <span className="text-muted-foreground">· NIF {o.nif} · Cat. {o.categoria}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
