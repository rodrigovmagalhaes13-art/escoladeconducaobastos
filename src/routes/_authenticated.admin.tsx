import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CATEGORIAS, formatCategorias, parseCategorias, toggleCategoria } from "@/lib/categorias";
import { EstadoBadge } from "./_authenticated.instrutor";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Administração — Bastos" }] }),
  component: AdminArea,
});

type Aluno = { id: string; nome_completo: string; nif: string; telefone: string | null; email: string | null; categoria: string; numero_processo: string | null; instrutor_id: string | null };
type Instrutor = { id: string; nome: string; email: string | null; telefone: string | null; user_id: string | null };
type Aula = { id: string; tipo: string; data: string; hora: string; estado: string; aluno: { nome_completo: string } | null; instrutor: { nome: string } | null };

function AdminArea() {
  const [tab, setTab] = useState<"dashboard" | "alunos" | "instrutores" | "aulas">("dashboard");
  return (
    <main className="max-w-7xl mx-auto px-6 py-12">
      <h1 className="text-4xl font-extrabold tracking-tighter mb-2">Administração</h1>
      <p className="text-muted-foreground text-sm mb-8">Gestão completa da Escola de Condução Bastos.</p>
      <div className="flex gap-2 mb-8 border-b border-border">
        {(["dashboard", "alunos", "instrutores", "aulas"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-3 text-xs font-bold uppercase tracking-widest border-b-2 -mb-px ${
              tab === t ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}>{t}</button>
        ))}
      </div>
      {tab === "dashboard" && <Dashboard />}
      {tab === "alunos" && <AlunosTab />}
      {tab === "instrutores" && <InstrutoresTab />}
      {tab === "aulas" && <AulasTab />}
    </main>
  );
}

function Dashboard() {
  const [stats, setStats] = useState<Record<string, number>>({});
  useEffect(() => {
    (async () => {
      const countAll = async (t: "alunos" | "instrutores") =>
        (await supabase.from(t).select("*", { count: "exact", head: true })).count ?? 0;
      const countAulas = async (col: "tipo" | "estado", val: string) =>
        (await supabase.from("aulas").select("*", { count: "exact", head: true }).eq(col as any, val as any)).count ?? 0;
      const [alunos, instrutores, teor, prat, pend, aceites, rec] = await Promise.all([
        countAll("alunos"), countAll("instrutores"),
        countAulas("tipo", "teorica"), countAulas("tipo", "pratica"),
        countAulas("estado", "pendente"), countAulas("estado", "aceite"), countAulas("estado", "recusada"),
      ]);
      setStats({ alunos, instrutores, teor, prat, pend, aceites, rec });
    })();
  }, []);
  const items: [string, string][] = [
    ["Alunos", "alunos"], ["Instrutores", "instrutores"], ["Aulas Teóricas", "teor"],
    ["Aulas Práticas", "prat"], ["Pendentes", "pend"], ["Confirmadas", "aceites"], ["Recusadas", "rec"],
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border border border-border">
      {items.map(([l, k]) => (
        <div key={k} className="bg-background p-6">
          <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{l}</div>
          <div className="text-4xl font-extrabold tracking-tighter mt-2">{stats[k] ?? "—"}</div>
        </div>
      ))}
    </div>
  );
}

function AlunosTab() {
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [q, setQ] = useState("");
  const [instrutores, setInstrutores] = useState<Instrutor[]>([]);
  const [editing, setEditing] = useState<Aluno | null>(null);
  const [showNew, setShowNew] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from("alunos").select("*").order("nome_completo");
    setAlunos((data ?? []) as Aluno[]);
    const { data: is } = await supabase.from("instrutores").select("*");
    setInstrutores((is ?? []) as Instrutor[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const term = q.toLowerCase().trim();
    if (!term) return alunos;
    return alunos.filter((a) =>
      a.nome_completo.toLowerCase().includes(term) ||
      a.nif.includes(term) ||
      (a.numero_processo ?? "").toLowerCase().includes(term) ||
      (a.telefone ?? "").includes(term)
    );
  }, [alunos, q]);

  async function eliminar(id: string) {
    if (!confirm("Eliminar aluno? Esta ação é irreversível.")) return;
    const { error } = await supabase.from("alunos").delete().eq("id", id);
    if (error) { toast.error("Erro."); return; }
    toast.success("Aluno eliminado."); load();
  }

  return (
    <div>
      <div className="flex gap-3 mb-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar por nome, NIF, processo, telefone…"
          className="flex-1 border border-border bg-background px-4 py-2 text-sm focus:outline-none focus:border-primary" />
        <button onClick={() => setShowNew(true)}
          className="px-4 py-2 bg-primary text-primary-foreground text-xs font-bold uppercase tracking-widest hover:brightness-110">+ Novo Aluno</button>
      </div>
      <div className="border border-border">
        <div className="grid grid-cols-12 gap-3 px-4 py-3 bg-secondary border-b border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          <div className="col-span-3">Nome</div><div className="col-span-2">NIF</div>
          <div className="col-span-2">Processo</div><div className="col-span-1">Cat.</div>
          <div className="col-span-2">Instrutor</div><div className="col-span-2 text-right">Ações</div>
        </div>
        {filtered.map((a) => (
          <div key={a.id} className="grid grid-cols-12 gap-3 px-4 py-3 border-b border-border last:border-0 items-center text-sm">
            <div className="col-span-3 font-medium">{a.nome_completo}</div>
            <div className="col-span-2 font-mono text-xs">{a.nif}</div>
            <div className="col-span-2 font-mono text-xs">{a.numero_processo ?? "—"}</div>
            <div className="col-span-1 font-mono text-xs">{a.categoria}</div>
            <div className="col-span-2 text-xs">{instrutores.find((i) => i.id === a.instrutor_id)?.nome ?? "—"}</div>
            <div className="col-span-2 flex justify-end gap-2">
              <button onClick={() => setEditing(a)} className="px-2 py-1 text-[10px] uppercase tracking-widest border border-border hover:bg-secondary">Editar</button>
              <button onClick={() => eliminar(a.id)} className="px-2 py-1 text-[10px] uppercase tracking-widest border border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground">Eliminar</button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <div className="p-6 text-center text-sm text-muted-foreground">Sem resultados.</div>}
      </div>

      {(editing || showNew) && (
        <AlunoForm
          aluno={editing}
          instrutores={instrutores}
          onClose={() => { setEditing(null); setShowNew(false); }}
          onSaved={() => { setEditing(null); setShowNew(false); load(); }}
        />
      )}
    </div>
  );
}

function AlunoForm({ aluno, instrutores, onClose, onSaved }: { aluno: Aluno | null; instrutores: Instrutor[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<Partial<Aluno>>(aluno ?? { categoria: "B" });
  const [saving, setSaving] = useState(false);
  const cats = parseCategorias(f.categoria);
  async function save() {
    if (!f.nome_completo || !f.nif) { toast.error("Nome e NIF obrigatórios."); return; }
    if (cats.length === 0) { toast.error("Escolha pelo menos uma categoria."); return; }
    setSaving(true);
    const payload = { ...f, categoria: formatCategorias(cats), instrutor_id: f.instrutor_id || null };
    const { error } = aluno
      ? await supabase.from("alunos").update(payload).eq("id", aluno.id)
      : await supabase.from("alunos").insert(payload as any);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Guardado."); onSaved();
  }
  return (
    <div className="fixed inset-0 bg-black/50 z-50 grid place-items-center p-6" onClick={onClose}>
      <div className="bg-background border border-border max-w-lg w-full p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-2xl font-extrabold tracking-tighter mb-6">{aluno ? "Editar aluno" : "Novo aluno"}</h3>
        <div className="space-y-3">
          {[
            ["nome_completo", "Nome Completo"], ["nif", "NIF"], ["telefone", "Telefone"], ["email", "Email"],
            ["morada", "Morada"], ["numero_processo", "N.º Processo"], ["observacoes", "Observações"],
          ].map(([k, l]) => (
            <div key={k}>
              <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">{l}</label>
              <input value={(f as any)[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })}
                className="w-full border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:border-primary" />
            </div>
          ))}
          <div>
            <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Categorias (pode escolher várias)</label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Categorias">
              {CATEGORIAS.map((c) => {
                const on = cats.includes(c);
                return (
                  <label key={c} className={`flex items-center gap-2 border px-3 py-2 text-sm font-mono cursor-pointer ${on ? "border-primary bg-primary text-white" : "border-border bg-background"}`}>
                    <input type="checkbox" checked={on} className="accent-white"
                      onChange={() => setF({ ...f, categoria: formatCategorias(toggleCategoria(cats, c)) })} />
                    {c}
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Instrutor atribuído</label>
            <select value={f.instrutor_id ?? ""} onChange={(e) => setF({ ...f, instrutor_id: e.target.value || null })}
              className="w-full border border-border bg-background px-3 py-2 text-sm">
              <option value="">— Nenhum —</option>
              {instrutores.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-xs uppercase tracking-widest border border-border">Cancelar</button>
          <button onClick={save} disabled={saving} className="px-4 py-2 text-xs uppercase tracking-widest bg-primary text-primary-foreground font-bold disabled:opacity-50">
            {saving ? "A guardar…" : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}

function InstrutoresTab() {
  const [items, setItems] = useState<Instrutor[]>([]);
  const [editing, setEditing] = useState<Instrutor | null>(null);
  const [showNew, setShowNew] = useState(false);
  const load = useCallback(async () => {
    const { data } = await supabase.from("instrutores").select("*").order("nome");
    setItems((data ?? []) as Instrutor[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function eliminar(id: string) {
    if (!confirm("Eliminar instrutor?")) return;
    const { error } = await supabase.from("instrutores").delete().eq("id", id);
    if (error) { toast.error("Erro."); return; }
    toast.success("Eliminado."); load();
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button onClick={() => setShowNew(true)} className="px-4 py-2 bg-primary text-primary-foreground text-xs font-bold uppercase tracking-widest">+ Novo Instrutor</button>
      </div>
      <div className="border border-border">
        <div className="grid grid-cols-12 gap-3 px-4 py-3 bg-secondary border-b border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          <div className="col-span-4">Nome</div><div className="col-span-4">Email</div>
          <div className="col-span-2">Telefone</div><div className="col-span-2 text-right">Ações</div>
        </div>
        {items.map((i) => (
          <div key={i.id} className="grid grid-cols-12 gap-3 px-4 py-3 border-b border-border last:border-0 items-center text-sm">
            <div className="col-span-4 font-medium">{i.nome}</div>
            <div className="col-span-4 font-mono text-xs">{i.email ?? "—"}</div>
            <div className="col-span-2 font-mono text-xs">{i.telefone ?? "—"}</div>
            <div className="col-span-2 flex justify-end gap-2">
              <button onClick={() => setEditing(i)} className="px-2 py-1 text-[10px] uppercase tracking-widest border border-border hover:bg-secondary">Editar</button>
              <button onClick={() => eliminar(i.id)} className="px-2 py-1 text-[10px] uppercase tracking-widest border border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground">Eliminar</button>
            </div>
          </div>
        ))}
      </div>
      {(editing || showNew) && (
        <InstrutorForm instrutor={editing} onClose={() => { setEditing(null); setShowNew(false); }}
          onSaved={() => { setEditing(null); setShowNew(false); load(); }} />
      )}
    </div>
  );
}

function InstrutorForm({ instrutor, onClose, onSaved }: { instrutor: Instrutor | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<Partial<Instrutor>>(instrutor ?? {});
  const [saving, setSaving] = useState(false);
  async function save() {
    if (!f.nome) { toast.error("Nome obrigatório."); return; }
    setSaving(true);
    const { error } = instrutor
      ? await supabase.from("instrutores").update(f).eq("id", instrutor.id)
      : await supabase.from("instrutores").insert(f as any);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Guardado."); onSaved();
  }
  return (
    <div className="fixed inset-0 bg-black/50 z-50 grid place-items-center p-6" onClick={onClose}>
      <div className="bg-background border border-border max-w-lg w-full p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-2xl font-extrabold tracking-tighter mb-6">{instrutor ? "Editar" : "Novo instrutor"}</h3>
        <div className="space-y-3">
          {[["nome", "Nome"], ["email", "Email"], ["telefone", "Telefone"]].map(([k, l]) => (
            <div key={k}>
              <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">{l}</label>
              <input value={(f as any)[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })}
                className="w-full border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:border-primary" />
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-4">
          Para o instrutor poder aceder à área privada, crie a conta em <strong>Cloud → Users</strong> e associe o <code>user_id</code>.
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-xs uppercase tracking-widest border border-border">Cancelar</button>
          <button onClick={save} disabled={saving} className="px-4 py-2 text-xs uppercase tracking-widest bg-primary text-primary-foreground font-bold disabled:opacity-50">
            {saving ? "A guardar…" : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}

function AulasTab() {
  const [aulas, setAulas] = useState<Aula[]>([]);
  const [tipo, setTipo] = useState<"todos" | "teorica" | "pratica">("todos");
  const [estado, setEstado] = useState<string>("todos");
  const load = useCallback(async () => {
    let q = supabase.from("aulas").select("id, tipo, data, hora, estado, aluno:alunos(nome_completo), instrutor:instrutores(nome)")
      .order("data", { ascending: false }).order("hora", { ascending: false }).limit(200);
    if (tipo !== "todos") q = q.eq("tipo", tipo);
    if (estado !== "todos") q = q.eq("estado", estado as any);
    const { data } = await q;
    setAulas((data ?? []) as unknown as Aula[]);
  }, [tipo, estado]);
  useEffect(() => { load(); }, [load]);

  async function cancelar(id: string) {
    if (!confirm("Cancelar esta aula?")) return;
    const { error } = await supabase.from("aulas").update({ estado: "cancelada" }).eq("id", id);
    if (error) { toast.error("Erro."); return; }
    toast.success("Cancelada."); load();
  }
  async function eliminar(id: string) {
    if (!confirm("Eliminar definitivamente?")) return;
    const { error } = await supabase.from("aulas").delete().eq("id", id);
    if (error) { toast.error("Erro."); return; }
    toast.success("Eliminada."); load();
  }
  async function decidir(id: string, novo: "aceite" | "recusada") {
    const { error } = await supabase.from("aulas").update({ estado: novo }).eq("id", id);
    if (error) { toast.error("Erro."); return; }
    toast.success(novo === "aceite" ? "Aula aceite." : "Aula recusada."); load();
  }

  return (
    <div>
      <div className="flex gap-3 mb-4 flex-wrap">
        <select value={tipo} onChange={(e) => setTipo(e.target.value as any)} className="border border-border bg-background px-3 py-2 text-sm">
          <option value="todos">Todos os tipos</option>
          <option value="teorica">Teóricas</option>
          <option value="pratica">Práticas</option>
        </select>
        <select value={estado} onChange={(e) => setEstado(e.target.value)} className="border border-border bg-background px-3 py-2 text-sm">
          <option value="todos">Todos os estados</option>
          <option value="pendente">Pendente</option><option value="aceite">Aceite</option>
          <option value="recusada">Recusada</option><option value="concluida">Concluída</option>
          <option value="cancelada">Cancelada</option>
        </select>
      </div>
      <div className="border border-border">
        <div className="grid grid-cols-12 gap-3 px-4 py-3 bg-secondary border-b border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          <div className="col-span-3">Aluno</div><div className="col-span-2">Instrutor</div>
          <div className="col-span-1">Tipo</div><div className="col-span-2">Data</div>
          <div className="col-span-1">Hora</div><div className="col-span-1">Estado</div>
          <div className="col-span-2 text-right">Ações</div>
        </div>
        {aulas.map((a) => (
          <div key={a.id} className="grid grid-cols-12 gap-3 px-4 py-3 border-b border-border last:border-0 items-center text-sm">
            <div className="col-span-3 font-medium">{a.aluno?.nome_completo ?? "—"}</div>
            <div className="col-span-2 text-xs">{a.instrutor?.nome ?? "—"}</div>
            <div className="col-span-1 font-mono text-xs capitalize">{a.tipo}</div>
            <div className="col-span-2 font-mono text-xs">{a.data}</div>
            <div className="col-span-1 font-mono text-xs">{a.hora.slice(0, 5)}</div>
            <div className="col-span-1"><EstadoBadge estado={a.estado} /></div>
            <div className="col-span-2 flex justify-end gap-1 flex-wrap">
              {a.estado === "pendente" && (
                <>
                  <button onClick={() => decidir(a.id, "aceite")} className="px-2 py-1 text-[10px] font-bold uppercase tracking-widest bg-green-600 text-white hover:brightness-110">Aceitar</button>
                  <button onClick={() => decidir(a.id, "recusada")} className="px-2 py-1 text-[10px] font-bold uppercase tracking-widest bg-destructive text-destructive-foreground hover:brightness-110">Recusar</button>
                </>
              )}
              <button onClick={() => cancelar(a.id)} className="px-2 py-1 text-[10px] uppercase tracking-widest border border-border hover:bg-secondary">Cancelar</button>
              <button onClick={() => eliminar(a.id)} className="px-2 py-1 text-[10px] uppercase tracking-widest border border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground">Apagar</button>
            </div>
          </div>
        ))}
        {aulas.length === 0 && <div className="p-6 text-center text-sm text-muted-foreground">Sem aulas.</div>}
      </div>
    </div>
  );
}
