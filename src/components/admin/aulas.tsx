import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ESTADOS_AULA, ESTADO_AULA, TIPO_AULA, type AulaEstado, type AulaTipo } from "@/lib/estados";
import { formatDataISO, hm, toISODate } from "@/lib/booking";
import { AlunoPicker, type AlunoOpcao } from "./aluno-picker";
import { Campo, Cartao, EstadoBadge, Modal, Titulo, Vazio, btnMini, btnPerigo, btnPrimario, btnSecundario, inputCls } from "@/components/ui-bastos";
import { toast } from "sonner";

type Linha = { id: string; tipo: AulaTipo; data: string; hora: string; estado: AulaEstado; aluno: { nome_completo: string } | null; instrutor: { nome: string } | null };

export function Aulas() {
  const qc = useQueryClient();
  const [tipo, setTipo] = useState<"todos" | AulaTipo>("todos");
  const [estado, setEstado] = useState<"todos" | AulaEstado>("todos");
  const [dia, setDia] = useState("");
  const [nova, setNova] = useState(false);

  const { data: aulas = [], isLoading } = useQuery({
    queryKey: ["admin-aulas", tipo, estado, dia],
    queryFn: async () => {
      let q = supabase.from("aulas").select("id, tipo, data, hora, estado, aluno:alunos(nome_completo), instrutor:instrutores(nome)")
        .order("data", { ascending: false }).order("hora", { ascending: false }).order("id").limit(200);
      if (tipo !== "todos") q = q.eq("tipo", tipo);
      if (estado !== "todos") q = q.eq("estado", estado);
      if (dia) q = q.eq("data", dia);
      return ((await q).data ?? []) as unknown as Linha[];
    },
  });
  const recarregar = () => Promise.all([qc.invalidateQueries({ queryKey: ["admin-aulas"] }), qc.invalidateQueries({ queryKey: ["admin-estatisticas"] })]);

  async function mudar(id: string, novo: AulaEstado) {
    const { error } = await supabase.from("aulas").update({ estado: novo }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Estado atualizado.");
    await recarregar();
  }
  async function apagar(id: string) {
    if (!window.confirm("Apagar definitivamente esta marcação?")) return;
    const { error } = await supabase.from("aulas").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    await recarregar();
  }

  return (
    <div>
      <Titulo titulo="Aulas" sub="Todas as marcações. Pode alterar o estado, registar aulas anteriores ou marcar em nome de um aluno."
        acao={<button type="button" className={btnPrimario} onClick={() => setNova(true)}>+ Registar aula</button>} />
      <div className="grid gap-3 sm:grid-cols-3 mb-4">
        <select aria-label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value as "todos" | AulaTipo)} className={inputCls}>
          <option value="todos">Todos os tipos</option><option value="teorica">Teóricas</option><option value="pratica">Práticas</option>
        </select>
        <select aria-label="Estado" value={estado} onChange={(e) => setEstado(e.target.value as "todos" | AulaEstado)} className={inputCls}>
          <option value="todos">Todos os estados</option>
          {ESTADOS_AULA.map((s) => <option key={s} value={s}>{ESTADO_AULA[s].label}</option>)}
        </select>
        <input aria-label="Dia" type="date" value={dia} onChange={(e) => setDia(e.target.value)} className={inputCls} />
      </div>
      <Cartao>
        {isLoading ? <p className="text-sm text-muted-foreground">A carregar…</p> : aulas.length === 0 ? <Vazio>Sem aulas.</Vazio> : (
          <ul className="divide-y divide-border">
            {aulas.map((a) => (
              <li key={a.id} className="py-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold truncate">{a.aluno?.nome_completo ?? "—"}</span><EstadoBadge estado={a.estado} />
                  </div>
                  <div className="text-xs text-muted-foreground capitalize truncate">
                    {TIPO_AULA[a.tipo]} · {formatDataISO(a.data)} · {hm(a.hora)}{a.instrutor && ` · ${a.instrutor.nome}`}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select aria-label="Alterar estado" value={a.estado} onChange={(e) => mudar(a.id, e.target.value as AulaEstado)} className={`${inputCls} !w-auto !py-1.5`}>
                    {ESTADOS_AULA.map((s) => <option key={s} value={s}>{ESTADO_AULA[s].label}</option>)}
                  </select>
                  <button type="button" className={`${btnPerigo} ${btnMini}`} onClick={() => apagar(a.id)}>Apagar</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {aulas.length === 200 && <p className="text-xs text-muted-foreground mt-3">A mostrar as 200 mais recentes. Use os filtros para ver outras.</p>}
      </Cartao>
      {nova && <NovaAula onClose={() => setNova(false)} onGuardado={async () => { setNova(false); await recarregar(); }} />}
    </div>
  );
}

function NovaAula({ onClose, onGuardado }: { onClose: () => void; onGuardado: () => void }) {
  const [aluno, setAluno] = useState<AlunoOpcao | null>(null);
  const [tipo, setTipo] = useState<AulaTipo>("pratica");
  const [data, setData] = useState(toISODate(new Date()));
  const [hora, setHora] = useState("09:00");
  const [estado, setEstado] = useState<AulaEstado>("concluida");
  const [instrutorId, setInstrutorId] = useState("");
  const { data: instrutores = [] } = useQuery({
    queryKey: ["admin-instrutores-nomes"],
    queryFn: async () => (await supabase.from("instrutores").select("id, nome").order("nome")).data ?? [],
  });

  async function guardar() {
    if (!aluno || !data || !hora) { toast.error("Escolha o aluno, a data e a hora."); return; }
    if (tipo === "pratica" && !instrutorId) { toast.error("Escolha o instrutor."); return; }
    const { error } = await supabase.from("aulas").insert({ aluno_id: aluno.id, tipo, data, hora, estado, instrutor_id: tipo === "pratica" ? instrutorId : null });
    if (error) { toast.error(error.message); return; }
    toast.success("Aula registada.");
    onGuardado();
  }

  return (
    <Modal titulo="Registar aula" onClose={onClose}>
      <div className="space-y-3">
        <Campo label="Aluno"><AlunoPicker valor={aluno} onEscolher={setAluno} /></Campo>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo label="Tipo"><select value={tipo} onChange={(e) => setTipo(e.target.value as AulaTipo)} className={inputCls}><option value="pratica">Prática</option><option value="teorica">Teórica</option></select></Campo>
          <Campo label="Estado"><select value={estado} onChange={(e) => setEstado(e.target.value as AulaEstado)} className={inputCls}>{ESTADOS_AULA.map((s) => <option key={s} value={s}>{ESTADO_AULA[s].label}</option>)}</select></Campo>
          <Campo label="Data"><input type="date" value={data} onChange={(e) => setData(e.target.value)} className={inputCls} /></Campo>
          <Campo label="Hora"><input type="time" value={hora} onChange={(e) => setHora(e.target.value)} className={inputCls} /></Campo>
        </div>
        {tipo === "pratica" && (
          <Campo label="Instrutor">
            <select value={instrutorId} onChange={(e) => setInstrutorId(e.target.value)} className={inputCls}>
              <option value="">— Escolha —</option>
              {instrutores.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
            </select>
          </Campo>
        )}
        <p className="text-xs text-muted-foreground">Use «Realizada» para registar aulas dadas antes da plataforma. Só as aulas realizadas contam para o progresso.</p>
      </div>
      <div className="flex justify-end gap-2 mt-6">
        <button type="button" className={btnSecundario} onClick={onClose}>Cancelar</button>
        <button type="button" className={btnPrimario} onClick={guardar}>Registar aula</button>
      </div>
    </Modal>
  );
}
