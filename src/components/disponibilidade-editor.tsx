import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DIAS_SEMANA, HORAS_PRATICA, hm } from "@/lib/booking";
import { toast } from "sonner";

const DIAS = [1, 2, 3, 4, 5, 6, 0];

// Grelha semanal: cada célula ligada é uma hora em que o instrutor aceita pedidos de aulas práticas.
export function DisponibilidadeEditor({ instrutorId }: { instrutorId: string }) {
  const qc = useQueryClient();
  const chave = ["disponibilidade", instrutorId];
  const { data: linhas = [], isLoading } = useQuery({
    queryKey: chave,
    queryFn: async () => (await supabase.from("instrutor_disponibilidade").select("id, dia_semana, hora").eq("instrutor_id", instrutorId)).data ?? [],
  });
  const mapa = new Map(linhas.map((l) => [`${l.dia_semana}_${hm(l.hora)}`, l.id]));
  const horas = [...new Set([...HORAS_PRATICA, ...linhas.map((l) => hm(l.hora))])].sort();

  async function alternar(dia: number, hora: string) {
    const id = mapa.get(`${dia}_${hora}`);
    const { error } = id
      ? await supabase.from("instrutor_disponibilidade").delete().eq("id", id)
      : await supabase.from("instrutor_disponibilidade").insert({ instrutor_id: instrutorId, dia_semana: dia, hora });
    if (error) { toast.error("Não foi possível atualizar a disponibilidade."); return; }
    await qc.invalidateQueries({ queryKey: chave });
  }

  if (isLoading) return <p className="text-sm text-muted-foreground">A carregar…</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] border-collapse text-sm">
        <thead>
          <tr>
            <th className="p-2 text-left font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Hora</th>
            {DIAS.map((d) => <th key={d} className="p-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{DIAS_SEMANA[d]?.slice(0, 3)}</th>)}
          </tr>
        </thead>
        <tbody>
          {horas.map((h) => (
            <tr key={h}>
              <td className="p-1 font-mono text-xs">{h}</td>
              {DIAS.map((d) => {
                const on = mapa.has(`${d}_${h}`);
                return (
                  <td key={d} className="p-1">
                    <button type="button" aria-pressed={on} aria-label={`${DIAS_SEMANA[d]} ${h}`} onClick={() => alternar(d, h)}
                      className={`w-full h-9 border text-[10px] font-mono uppercase ${on ? "bg-primary border-primary text-primary-foreground" : "bg-background border-border text-muted-foreground hover:border-foreground/40"}`}>
                      {on ? "Livre" : "—"}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
