import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIAS, formatCategorias, toggleCategoria, type Categoria } from "@/lib/categorias";
import { formatDataHora } from "@/lib/booking";
import type { EstadoConta, Papel } from "@/lib/papeis";
import { AlunoPicker, type AlunoOpcao } from "./aluno-picker";
import { Campo, Cartao, Modal, Titulo, Vazio, btnMini, btnPerigo, btnPrimario, btnSecundario, inputCls, rotulo } from "@/components/ui-bastos";
import { toast } from "sonner";

type Perfil = { id: string; nome_completo: string; email: string | null; estado: EstadoConta; created_at: string };
const PAPEL: Record<Papel, string> = { aluno: "Aluno", instrutor: "Instrutor", admin: "Administrador" };

export function Contas() {
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState<EstadoConta>("pendente");
  const [aValidar, setAValidar] = useState<Perfil | null>(null);

  const { data: perfis = [], isLoading } = useQuery({
    queryKey: ["admin-contas", filtro],
    queryFn: async () => ((await supabase.from("profiles").select("id, nome_completo, email, estado, created_at").eq("estado", filtro).order("created_at", { ascending: false }).limit(200)).data ?? []) as Perfil[],
  });
  const { data: papeis = {} } = useQuery({
    queryKey: ["admin-papeis"],
    queryFn: async () => {
      const mapa: Record<string, Papel[]> = {};
      for (const r of (await supabase.from("user_roles").select("user_id, role")).data ?? []) (mapa[r.user_id] ??= []).push(r.role);
      return mapa;
    },
  });

  const recarregar = () => Promise.all(["admin-contas", "admin-papeis", "admin-estatisticas", "admin-alunos", "admin-instrutores"].map((k) => qc.invalidateQueries({ queryKey: [k] })));

  async function recusar(p: Perfil) {
    if (!window.confirm(`Recusar o acesso de ${p.nome_completo || p.email}?`)) return;
    const { error } = await supabase.rpc("recusar_conta", { _user_id: p.id });
    if (error) { toast.error(error.message); return; }
    toast.success("Acesso recusado.");
    await recarregar();
  }

  return (
    <div>
      <Titulo titulo="Contas" sub="Valide os registos de quem está efetivamente inscrito na escola." />
      <div role="tablist" className="inline-grid grid-cols-3 border border-border bg-background mb-4">
        {(["pendente", "aprovada", "recusada"] as const).map((e) => (
          <button key={e} type="button" role="tab" aria-selected={filtro === e} onClick={() => setFiltro(e)}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-widest ${filtro === e ? "bg-foreground text-background" : "hover:bg-secondary"}`}>
            {e === "pendente" ? "Por validar" : e === "aprovada" ? "Aprovadas" : "Recusadas"}
          </button>
        ))}
      </div>
      <Cartao>
        {isLoading ? <p className="text-sm text-muted-foreground">A carregar…</p> : perfis.length === 0 ? <Vazio>Sem contas neste estado.</Vazio> : (
          <ul className="divide-y divide-border">
            {perfis.map((p) => (
              <li key={p.id} className="py-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <div className="font-bold truncate">{p.nome_completo || "(sem nome)"}</div>
                  <div className="text-sm text-muted-foreground truncate">{p.email}</div>
                  <div className={rotulo}>
                    Registo: {formatDataHora(p.created_at)}
                    {(papeis[p.id] ?? []).length > 0 && ` · ${(papeis[p.id] ?? []).map((r) => PAPEL[r]).join(", ")}`}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {p.estado !== "aprovada" && <button type="button" className={`${btnPrimario} ${btnMini}`} onClick={() => setAValidar(p)}>Validar</button>}
                  {p.estado !== "recusada" && <button type="button" className={`${btnPerigo} ${btnMini}`} onClick={() => recusar(p)}>{p.estado === "aprovada" ? "Revogar acesso" : "Recusar"}</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Cartao>
      {aValidar && <Validar perfil={aValidar} onClose={() => setAValidar(null)} onFeito={async () => { setAValidar(null); await recarregar(); }} />}
    </div>
  );
}

function Validar({ perfil, onClose, onFeito }: { perfil: Perfil; onClose: () => void; onFeito: () => void }) {
  const [papel, setPapel] = useState<Papel>("aluno");
  const [ficha, setFicha] = useState<AlunoOpcao | null>(null);
  const [nova, setNova] = useState(false);
  const [nif, setNif] = useState("");
  const [cats, setCats] = useState<Categoria[]>(["B"]);
  const [instrutorId, setInstrutorId] = useState("");
  const [aGuardar, setAGuardar] = useState(false);

  const { data: instrutores = [] } = useQuery({
    queryKey: ["admin-instrutores-livres"],
    queryFn: async () => (await supabase.from("instrutores").select("id, nome").is("user_id", null).order("nome")).data ?? [],
  });

  async function validar() {
    setAGuardar(true);
    try {
      let fichaId: string | undefined;
      if (papel === "aluno") {
        if (nova) {
          if (!/^\d{9}$/.test(nif)) throw new Error("O NIF deve ter 9 dígitos.");
          if (cats.length === 0) throw new Error("Escolha pelo menos uma categoria.");
          const { data, error } = await supabase.from("alunos").insert({ nome_completo: perfil.nome_completo, nif, categoria: formatCategorias(cats), email: perfil.email }).select("id").single();
          if (error) throw new Error(error.code === "23505" ? "Já existe uma ficha com este NIF. Associe a ficha existente." : error.message);
          fichaId = data.id;
        } else {
          if (!ficha) throw new Error("Escolha a ficha do aluno.");
          fichaId = ficha.id;
        }
      } else if (papel === "instrutor") {
        if (!instrutorId) throw new Error("Escolha o instrutor.");
        fichaId = instrutorId;
      }
      const args: { _user_id: string; _papel: Papel; _ficha_id?: string } = { _user_id: perfil.id, _papel: papel };
      if (fichaId) args._ficha_id = fichaId;
      const { error } = await supabase.rpc("validar_conta", args);
      if (error) throw new Error(error.message);
      toast.success("Conta validada.");
      onFeito();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível validar.");
    } finally {
      setAGuardar(false);
    }
  }

  return (
    <Modal titulo="Validar conta" onClose={onClose}>
      <p className="text-sm mb-4"><span className="font-bold">{perfil.nome_completo || "(sem nome)"}</span><br /><span className="text-muted-foreground">{perfil.email}</span></p>
      <div className="space-y-4">
        <Campo label="Tipo de utilizador">
          <select value={papel} onChange={(e) => setPapel(e.target.value as Papel)} className={inputCls}>
            <option value="aluno">Aluno</option><option value="instrutor">Instrutor</option><option value="admin">Administrador / Secretaria</option>
          </select>
        </Campo>
        {papel === "aluno" && (
          <div className="space-y-3">
            <span className={rotulo}>Ficha de aluno</span>
            {!nova ? (
              <>
                <AlunoPicker valor={ficha} onEscolher={setFicha} soSemConta inicial={perfil.nome_completo.split(" ")[0] ?? ""} />
                <button type="button" className="text-xs text-primary underline" onClick={() => setNova(true)}>O aluno ainda não tem ficha — criar nova</button>
              </>
            ) : (
              <>
                <Campo label="NIF"><input inputMode="numeric" value={nif} onChange={(e) => setNif(e.target.value.replace(/\D/g, "").slice(0, 9))} className={inputCls} /></Campo>
                <div role="group" aria-label="Categorias" className="flex flex-wrap gap-2">
                  {CATEGORIAS.map((c) => (
                    <label key={c} className={`flex items-center gap-2 border px-3 py-2 text-sm font-mono cursor-pointer ${cats.includes(c) ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
                      <input type="checkbox" className="accent-white" checked={cats.includes(c)} onChange={() => setCats(toggleCategoria(cats, c))} />{c}
                    </label>
                  ))}
                </div>
                <button type="button" className="text-xs text-primary underline" onClick={() => setNova(false)}>Associar a uma ficha existente</button>
              </>
            )}
          </div>
        )}
        {papel === "instrutor" && (
          <Campo label="Instrutor" nota="Só aparecem instrutores ainda sem conta. Crie primeiro o instrutor em «Instrutores», se necessário.">
            <select value={instrutorId} onChange={(e) => setInstrutorId(e.target.value)} className={inputCls}>
              <option value="">— Escolha —</option>
              {instrutores.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
            </select>
          </Campo>
        )}
        {papel === "admin" && <p className="text-sm text-destructive">Esta pessoa passa a ter acesso total à administração da escola.</p>}
      </div>
      <div className="flex justify-end gap-2 mt-6">
        <button type="button" className={btnSecundario} onClick={onClose}>Cancelar</button>
        <button type="button" className={btnPrimario} disabled={aGuardar} onClick={validar}>{aGuardar ? "A validar…" : "Validar conta"}</button>
      </div>
    </Modal>
  );
}
