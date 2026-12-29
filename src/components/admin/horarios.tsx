import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DIAS_SEMANA, hm } from "@/lib/booking";
import { Campo, Cartao, Titulo, Vazio, btnMini, btnPerigo, btnPrimario, btnSecundario, inputCls } from "@/components/ui-bastos";
import { toast } from "sonner";

export function Horarios() {
  const qc = useQueryClient();
  const [etiqueta, setEtiqueta] = useState("");
  const [dia, setDia] = useState(1);
  const [inicio, setInicio] = useState("11:00");
  const [fim, setFim] = useState("13:00");
  const [capacidade, setCapacidade] = useState(20);
  const { data: horarios = [] } = useQuery({
    queryKey: ["horarios-teoricos", "admin"],
    queryFn: async () => (await supabase.from("horarios_teoricos").select("*").order("dia_semana").order("hora_inicio")).data ?? [],
  });
  const recarregar = () => qc.invalidateQueries({ queryKey: ["horarios-teoricos"] });

  async function adicionar() {
    if (!etiqueta.trim() || inicio >= fim || capacidade < 1) { toast.error("Indique o nome, um horário válido e a lotação."); return; }
    const { error } = await supabase.from("horarios_teoricos").insert({ etiqueta: etiqueta.trim(), dia_semana: dia, hora_inicio: inicio, hora_fim: fim, capacidade });
    if (error) { toast.error(error.code === "23505" ? "Já existe uma sessão nesse dia e hora." : error.message); return; }
    setEtiqueta("");
    toast.success("Sessão criada.");
    await recarregar();
  }
  async function alterar(id: string, dados: { ativo?: boolean; capacidade?: number }) {
    const { error } = await supabase.from("horarios_teoricos").update(dados).eq("id", id);
    if (error) { toast.error(error.message); return; }
    await recarregar();
  }
  async function apagar(id: string) {
    if (!window.confirm("Apagar esta sessão semanal?")) return;
    const { error } = await supabase.from("horarios_teoricos").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    await recarregar();
  }

  return (
    <div>
      <Titulo titulo="Horários" sub="Sessões teóricas semanais. Os horários das aulas práticas são definidos em «Instrutores»." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] items-start">
        <Cartao titulo="Sessões teóricas">
          {horarios.length === 0 ? <Vazio>Sem sessões.</Vazio> : (
            <ul className="divide-y divide-border">
              {horarios.map((h) => (
                <li key={h.id} className="py-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className={`min-w-0 ${h.ativo ? "" : "text-muted-foreground"}`}>
                    <div className="font-bold">{DIAS_SEMANA[h.dia_semana]} · {hm(h.hora_inicio)}–{hm(h.hora_fim)}</div>
                    <div className="text-xs text-muted-foreground">{h.etiqueta}{!h.ativo && " · suspensa"}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input aria-label="Lotação" type="number" min={1} defaultValue={h.capacidade} className={`${inputCls} !w-20 !py-1.5`}
                      onBlur={(e) => { const v = Number(e.target.value); if (v >= 1 && v !== h.capacidade) void alterar(h.id, { capacidade: v }); }} />
                    <button type="button" className={`${btnSecundario} ${btnMini}`} onClick={() => alterar(h.id, { ativo: !h.ativo })}>{h.ativo ? "Suspender" : "Ativar"}</button>
                    <button type="button" className={`${btnPerigo} ${btnMini}`} onClick={() => apagar(h.id)}>Apagar</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
        <Cartao titulo="Nova sessão teórica">
          <div className="space-y-3">
            <Campo label="Nome"><input value={etiqueta} onChange={(e) => setEtiqueta(e.target.value)} placeholder="Ex.: Manhã" className={inputCls} /></Campo>
            <Campo label="Dia da semana"><select value={dia} onChange={(e) => setDia(Number(e.target.value))} className={inputCls}>{DIAS_SEMANA.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></Campo>
            <div className="grid grid-cols-2 gap-3">
              <Campo label="Início"><input type="time" value={inicio} onChange={(e) => setInicio(e.target.value)} className={inputCls} /></Campo>
              <Campo label="Fim"><input type="time" value={fim} onChange={(e) => setFim(e.target.value)} className={inputCls} /></Campo>
            </div>
            <Campo label="Lotação"><input type="number" min={1} value={capacidade} onChange={(e) => setCapacidade(Number(e.target.value))} className={inputCls} /></Campo>
            <button type="button" className={btnPrimario} onClick={adicionar}>Criar sessão</button>
          </div>
        </Cartao>
      </div>
    </div>
  );
}
