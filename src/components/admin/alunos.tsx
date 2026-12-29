import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { CATEGORIAS, formatCategorias, parseCategorias, toggleCategoria } from "@/lib/categorias";
import { ESTADO_EXAME, TIPO_EXAME, type ExameEstado, type ExameTipo } from "@/lib/estados";
import { formatDataISO } from "@/lib/booking";
import { limparTermo } from "./aluno-picker";
import { Campo, Cartao, ExameBadge, Modal, Titulo, Vazio, btnMini, btnPerigo, btnPrimario, btnSecundario, inputCls, rotulo } from "@/components/ui-bastos";
import { toast } from "sonner";

type Aluno = Tables<"alunos">;
type Instrutor = { id: string; nome: string };

export function Alunos() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [editar, setEditar] = useState<Aluno | "novo" | null>(null);
  const [exames, setExames] = useState<Aluno | null>(null);
  const [notificar, setNotificar] = useState<Aluno | null>(null);
  const termo = limparTermo(q);

  const { data: alunos = [], isLoading } = useQuery({
    queryKey: ["admin-alunos", termo],
    queryFn: async () => {
      let query = supabase.from("alunos").select("*").order("nome_completo").limit(200);
      if (termo) query = query.or(`nome_completo.ilike.%${termo}%,numero_processo.ilike.%${termo}%,nif.ilike.%${termo}%`);
      return (await query).data ?? [];
    },
  });
  const { data: instrutores = [] } = useQuery({
    queryKey: ["admin-instrutores-nomes"],
    queryFn: async () => ((await supabase.from("instrutores").select("id, nome").order("nome")).data ?? []) as Instrutor[],
  });
  const recarregar = () => Promise.all([qc.invalidateQueries({ queryKey: ["admin-alunos"] }), qc.invalidateQueries({ queryKey: ["admin-estatisticas"] })]);

  async function eliminar(a: Aluno) {
    if (!window.confirm(`Eliminar ${a.nome_completo}? As aulas e exames deste aluno também são apagados.`)) return;
    const { error } = await supabase.from("alunos").delete().eq("id", a.id);
    if (error) { toast.error("Não foi possível eliminar."); return; }
    toast.success("Aluno eliminado.");
    await recarregar();
  }

  return (
    <div>
      <Titulo titulo="Alunos" sub="Fichas, instrutor atribuído, número de aluno, categorias e aulas necessárias."
        acao={<button type="button" className={btnPrimario} onClick={() => setEditar("novo")}>+ Novo aluno</button>} />
      <input aria-label="Pesquisar alunos" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar por nome, n.º de aluno ou NIF…" className={`${inputCls} mb-4`} />
      <Cartao>
        {isLoading ? <p className="text-sm text-muted-foreground">A carregar…</p> : alunos.length === 0 ? <Vazio>Sem resultados.</Vazio> : (
          <ul className="divide-y divide-border">
            {alunos.map((a) => (
              <li key={a.id} className="py-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <div className="min-w-0">
                  <div className="font-bold truncate">{a.nome_completo}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    N.º {a.numero_processo ?? "—"} · NIF {a.nif} · Cat. {a.categoria} · Instrutor: {instrutores.find((i) => i.id === a.instrutor_id)?.nome ?? "por atribuir"}
                  </div>
                  <div className={rotulo}>{a.user_id ? "Com conta na plataforma" : "Sem conta"}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={`${btnSecundario} ${btnMini}`} onClick={() => setEditar(a)}>Editar</button>
                  <button type="button" className={`${btnSecundario} ${btnMini}`} onClick={() => setExames(a)}>Exames</button>
                  {a.user_id && <button type="button" className={`${btnSecundario} ${btnMini}`} onClick={() => setNotificar(a)}>Notificar</button>}
                  <button type="button" className={`${btnPerigo} ${btnMini}`} onClick={() => eliminar(a)}>Eliminar</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {alunos.length === 200 && <p className="text-xs text-muted-foreground mt-3">A mostrar os primeiros 200. Use a pesquisa para encontrar outros alunos.</p>}
      </Cartao>
      {editar && <AlunoForm aluno={editar === "novo" ? null : editar} instrutores={instrutores} onClose={() => setEditar(null)} onGuardado={async () => { setEditar(null); await recarregar(); }} />}
      {exames && <Exames aluno={exames} onClose={() => setExames(null)} />}
      {notificar && <Notificar aluno={notificar} onClose={() => setNotificar(null)} />}
    </div>
  );
}

const TEXTO: [keyof Aluno & string, string][] = [
  ["nome_completo", "Nome completo"], ["nif", "NIF"], ["numero_processo", "N.º de aluno"],
  ["telefone", "Telefone"], ["email", "Email"], ["morada", "Morada"],
];
const NUMEROS: [keyof Aluno & string, string][] = [
  ["aulas_teoricas_necessarias", "Teóricas necessárias"], ["aulas_praticas_necessarias", "Práticas necessárias"],
  ["teoricas_anteriores", "Teóricas já feitas antes da plataforma"], ["praticas_anteriores", "Práticas já feitas antes da plataforma"],
];

function AlunoForm({ aluno, instrutores, onClose, onGuardado }: { aluno: Aluno | null; instrutores: Instrutor[]; onClose: () => void; onGuardado: () => void }) {
  const [f, setF] = useState<Partial<Aluno>>(aluno ?? { categoria: "B", aulas_teoricas_necessarias: 28, aulas_praticas_necessarias: 32, teoricas_anteriores: 0, praticas_anteriores: 0, pode_escolher_instrutor: false });
  const [aGuardar, setAGuardar] = useState(false);
  const cats = parseCategorias(f.categoria);

  async function guardar() {
    if (!f.nome_completo?.trim() || !/^\d{9}$/.test(f.nif ?? "")) { toast.error("Indique o nome e um NIF com 9 dígitos."); return; }
    if (cats.length === 0) { toast.error("Escolha pelo menos uma categoria."); return; }
    setAGuardar(true);
    const dados = {
      nome_completo: f.nome_completo.trim(), nif: f.nif ?? "", categoria: formatCategorias(cats),
      numero_processo: f.numero_processo?.trim() || null, telefone: f.telefone?.trim() || null, email: f.email?.trim() || null,
      morada: f.morada?.trim() || null, observacoes: f.observacoes?.trim() || null, instrutor_id: f.instrutor_id || null,
      aulas_teoricas_necessarias: Math.max(0, f.aulas_teoricas_necessarias ?? 0), aulas_praticas_necessarias: Math.max(0, f.aulas_praticas_necessarias ?? 0),
      teoricas_anteriores: Math.max(0, f.teoricas_anteriores ?? 0), praticas_anteriores: Math.max(0, f.praticas_anteriores ?? 0),
      pode_escolher_instrutor: !!f.pode_escolher_instrutor,
    };
    const { error } = aluno ? await supabase.from("alunos").update(dados).eq("id", aluno.id) : await supabase.from("alunos").insert(dados);
    setAGuardar(false);
    if (error) { toast.error(error.code === "23505" ? "Já existe um aluno com este NIF ou n.º de aluno." : error.message); return; }
    toast.success("Guardado.");
    onGuardado();
  }

  return (
    <Modal titulo={aluno ? "Editar aluno" : "Novo aluno"} onClose={onClose} largo>
      <div className="grid gap-3 sm:grid-cols-2">
        {TEXTO.map(([k, l]) => (
          <Campo key={k} label={l}><input value={(f[k] as string | null | undefined) ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={inputCls} /></Campo>
        ))}
        <div className="sm:col-span-2">
          <span className={`${rotulo} block mb-1.5`}>Categorias (pode escolher várias)</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Categorias">
            {CATEGORIAS.map((c) => {
              const on = cats.includes(c);
              return (
                <label key={c} className={`flex items-center gap-2 border px-3 py-2 text-sm font-mono cursor-pointer ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>
                  <input type="checkbox" checked={on} className="accent-white" onChange={() => setF({ ...f, categoria: formatCategorias(toggleCategoria(cats, c)) })} />{c}
                </label>
              );
            })}
          </div>
        </div>
        <Campo label="Instrutor atribuído">
          <select value={f.instrutor_id ?? ""} onChange={(e) => setF({ ...f, instrutor_id: e.target.value || null })} className={inputCls}>
            <option value="">— Nenhum —</option>
            {instrutores.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
          </select>
        </Campo>
        <label className="flex items-center gap-3 text-sm sm:mt-6 cursor-pointer">
          <input type="checkbox" className="accent-primary" checked={!!f.pode_escolher_instrutor} onChange={(e) => setF({ ...f, pode_escolher_instrutor: e.target.checked })} />
          Autorizar a escolha de outro instrutor
        </label>
        {NUMEROS.map(([k, l]) => (
          <Campo key={k} label={l}><input type="number" min={0} value={(f[k] as number | undefined) ?? 0} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} className={inputCls} /></Campo>
        ))}
        <div className="sm:col-span-2">
          <Campo label="Observações"><textarea rows={2} value={f.observacoes ?? ""} onChange={(e) => setF({ ...f, observacoes: e.target.value })} className={inputCls} /></Campo>
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-6">
        <button type="button" className={btnSecundario} onClick={onClose}>Cancelar</button>
        <button type="button" className={btnPrimario} disabled={aGuardar} onClick={guardar}>{aGuardar ? "A guardar…" : "Guardar"}</button>
      </div>
    </Modal>
  );
}

function Exames({ aluno, onClose }: { aluno: Aluno; onClose: () => void }) {
  const qc = useQueryClient();
  const [tipo, setTipo] = useState<ExameTipo>("teorico");
  const [data, setData] = useState("");
  const [estado, setEstado] = useState<ExameEstado>("marcado");
  const [obs, setObs] = useState("");
  const chave = ["admin-exames", aluno.id];
  const { data: exames = [] } = useQuery({
    queryKey: chave,
    queryFn: async () => (await supabase.from("exames").select("*").eq("aluno_id", aluno.id).order("created_at", { ascending: false })).data ?? [],
  });
  const recarregar = () => Promise.all([qc.invalidateQueries({ queryKey: chave }), qc.invalidateQueries({ queryKey: ["admin-estatisticas"] })]);

  async function adicionar() {
    const { error } = await supabase.from("exames").insert({ aluno_id: aluno.id, tipo, estado, data: data || null, observacoes: obs.trim() || null });
    if (error) { toast.error(error.message); return; }
    setObs(""); setData("");
    toast.success("Exame registado.");
    await recarregar();
  }
  async function mudar(id: string, novo: ExameEstado) {
    const { error } = await supabase.from("exames").update({ estado: novo }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    await recarregar();
  }
  async function apagar(id: string) {
    if (!window.confirm("Apagar este registo de exame?")) return;
    const { error } = await supabase.from("exames").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    await recarregar();
  }

  return (
    <Modal titulo={`Exames — ${aluno.nome_completo}`} onClose={onClose} largo>
      <ul className="divide-y divide-border mb-6">
        {exames.length === 0 && <li className="py-3 text-sm text-muted-foreground">Sem exames registados.</li>}
        {exames.map((e) => (
          <li key={e.id} className="py-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center text-sm">
            <div className="min-w-0">
              <span className="font-bold">{TIPO_EXAME[e.tipo]}</span> <ExameBadge estado={e.estado} />
              <div className="text-muted-foreground capitalize">{e.data ? formatDataISO(e.data) : "Data por definir"}{e.observacoes && ` · ${e.observacoes}`}</div>
            </div>
            <div className="flex gap-2">
              <select aria-label="Resultado" value={e.estado} onChange={(ev) => mudar(e.id, ev.target.value as ExameEstado)} className={`${inputCls} !w-auto !py-1.5`}>
                {(Object.keys(ESTADO_EXAME) as ExameEstado[]).map((s) => <option key={s} value={s}>{ESTADO_EXAME[s].label}</option>)}
              </select>
              <button type="button" className={`${btnPerigo} ${btnMini}`} onClick={() => apagar(e.id)}>Apagar</button>
            </div>
          </li>
        ))}
      </ul>
      <h4 className={`${rotulo} mb-3`}>Registar exame</h4>
      <div className="grid gap-3 sm:grid-cols-3">
        <Campo label="Tipo"><select value={tipo} onChange={(e) => setTipo(e.target.value as ExameTipo)} className={inputCls}><option value="teorico">Teórico</option><option value="pratico">Prático</option></select></Campo>
        <Campo label="Data"><input type="date" value={data} onChange={(e) => setData(e.target.value)} className={inputCls} /></Campo>
        <Campo label="Estado"><select value={estado} onChange={(e) => setEstado(e.target.value as ExameEstado)} className={inputCls}>{(Object.keys(ESTADO_EXAME) as ExameEstado[]).map((s) => <option key={s} value={s}>{ESTADO_EXAME[s].label}</option>)}</select></Campo>
        <div className="sm:col-span-3"><Campo label="Observações"><input value={obs} onChange={(e) => setObs(e.target.value)} className={inputCls} /></Campo></div>
      </div>
      <div className="flex justify-end mt-4"><button type="button" className={btnPrimario} onClick={adicionar}>Registar exame</button></div>
    </Modal>
  );
}

function Notificar({ aluno, onClose }: { aluno: Aluno; onClose: () => void }) {
  const [titulo, setTitulo] = useState("");
  const [mensagem, setMensagem] = useState("");
  async function enviar() {
    if (!aluno.user_id || !titulo.trim()) { toast.error("Indique o título."); return; }
    const { error } = await supabase.rpc("enviar_notificacao", { _user_id: aluno.user_id, _titulo: titulo, _mensagem: mensagem });
    if (error) { toast.error(error.message); return; }
    toast.success("Notificação enviada.");
    onClose();
  }
  return (
    <Modal titulo={`Notificar ${aluno.nome_completo}`} onClose={onClose}>
      <div className="space-y-3">
        <Campo label="Título"><input value={titulo} onChange={(e) => setTitulo(e.target.value)} className={inputCls} /></Campo>
        <Campo label="Mensagem"><textarea rows={4} value={mensagem} onChange={(e) => setMensagem(e.target.value)} className={inputCls} /></Campo>
      </div>
      <div className="flex justify-end gap-2 mt-6">
        <button type="button" className={btnSecundario} onClick={onClose}>Cancelar</button>
        <button type="button" className={btnPrimario} onClick={enviar}>Enviar notificação</button>
      </div>
    </Modal>
  );
}
