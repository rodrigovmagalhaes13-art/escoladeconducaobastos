import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { DisponibilidadeEditor } from "@/components/disponibilidade-editor";
import { Campo, Cartao, Modal, Titulo, Vazio, btnMini, btnPerigo, btnPrimario, btnSecundario, inputCls, rotulo } from "@/components/ui-bastos";
import { toast } from "sonner";

type Instrutor = Tables<"instrutores">;

export function Instrutores() {
  const qc = useQueryClient();
  const [editar, setEditar] = useState<Instrutor | "novo" | null>(null);
  const [horario, setHorario] = useState<Instrutor | null>(null);
  const { data: instrutores = [], isLoading } = useQuery({
    queryKey: ["admin-instrutores"],
    queryFn: async () => (await supabase.from("instrutores").select("*").order("nome")).data ?? [],
  });
  const { data: contagem = {} } = useQuery({
    queryKey: ["admin-alunos", "por-instrutor"],
    queryFn: async () => {
      const mapa: Record<string, number> = {};
      for (const a of (await supabase.from("alunos").select("instrutor_id").not("instrutor_id", "is", null).limit(1000)).data ?? []) {
        if (a.instrutor_id) mapa[a.instrutor_id] = (mapa[a.instrutor_id] ?? 0) + 1;
      }
      return mapa;
    },
  });
  const recarregar = () => Promise.all(["admin-instrutores", "admin-instrutores-nomes", "admin-estatisticas", "instrutores-nomes"].map((k) => qc.invalidateQueries({ queryKey: [k] })));

  async function eliminar(i: Instrutor) {
    if (!window.confirm(`Eliminar ${i.nome}?`)) return;
    const { error } = await supabase.from("instrutores").delete().eq("id", i.id);
    if (error) { toast.error("Não foi possível eliminar. Se o instrutor tem aulas, marque-o como inativo."); return; }
    toast.success("Instrutor eliminado.");
    await recarregar();
  }

  return (
    <div>
      <Titulo titulo="Instrutores" sub="Fichas, contas e horários disponíveis de cada instrutor."
        acao={<button type="button" className={btnPrimario} onClick={() => setEditar("novo")}>+ Novo instrutor</button>} />
      <Cartao>
        {isLoading ? <p className="text-sm text-muted-foreground">A carregar…</p> : instrutores.length === 0 ? <Vazio>Sem instrutores.</Vazio> : (
          <ul className="divide-y divide-border">
            {instrutores.map((i) => (
              <li key={i.id} className="py-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <div className="min-w-0">
                  <div className="font-bold truncate">{i.nome}{i.estado === "inativo" && <span className="text-muted-foreground font-normal"> (inativo)</span>}</div>
                  <div className="text-xs text-muted-foreground truncate">{i.email ?? "sem email"} · {i.telefone ?? "sem telefone"} · {contagem[i.id] ?? 0} alunos</div>
                  <div className={rotulo}>{i.user_id ? "Com conta na plataforma" : "Sem conta — o instrutor regista-se e a conta é validada em «Contas»"}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={`${btnSecundario} ${btnMini}`} onClick={() => setEditar(i)}>Editar</button>
                  <button type="button" className={`${btnSecundario} ${btnMini}`} onClick={() => setHorario(i)}>Horários</button>
                  <button type="button" className={`${btnPerigo} ${btnMini}`} onClick={() => eliminar(i)}>Eliminar</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Cartao>
      {editar && <InstrutorForm instrutor={editar === "novo" ? null : editar} onClose={() => setEditar(null)} onGuardado={async () => { setEditar(null); await recarregar(); }} />}
      {horario && (
        <Modal titulo={`Horários — ${horario.nome}`} onClose={() => setHorario(null)} largo>
          <p className="text-sm text-muted-foreground mb-4">Horas em que este instrutor aceita pedidos de aulas práticas.</p>
          <DisponibilidadeEditor instrutorId={horario.id} />
        </Modal>
      )}
    </div>
  );
}

function InstrutorForm({ instrutor, onClose, onGuardado }: { instrutor: Instrutor | null; onClose: () => void; onGuardado: () => void }) {
  const [nome, setNome] = useState(instrutor?.nome ?? "");
  const [email, setEmail] = useState(instrutor?.email ?? "");
  const [telefone, setTelefone] = useState(instrutor?.telefone ?? "");
  const [estado, setEstado] = useState<Instrutor["estado"]>(instrutor?.estado ?? "ativo");
  async function guardar() {
    if (!nome.trim()) { toast.error("Indique o nome."); return; }
    const dados = { nome: nome.trim(), email: email.trim() || null, telefone: telefone.trim() || null, estado };
    const { error } = instrutor ? await supabase.from("instrutores").update(dados).eq("id", instrutor.id) : await supabase.from("instrutores").insert(dados);
    if (error) { toast.error(error.message); return; }
    toast.success("Guardado.");
    onGuardado();
  }
  return (
    <Modal titulo={instrutor ? "Editar instrutor" : "Novo instrutor"} onClose={onClose}>
      <div className="space-y-3">
        <Campo label="Nome"><input value={nome} onChange={(e) => setNome(e.target.value)} className={inputCls} /></Campo>
        <Campo label="Email"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></Campo>
        <Campo label="Telefone"><input value={telefone} onChange={(e) => setTelefone(e.target.value)} className={inputCls} /></Campo>
        <Campo label="Estado"><select value={estado} onChange={(e) => setEstado(e.target.value as Instrutor["estado"])} className={inputCls}><option value="ativo">Ativo</option><option value="inativo">Inativo</option></select></Campo>
      </div>
      <div className="flex justify-end gap-2 mt-6">
        <button type="button" className={btnSecundario} onClick={onClose}>Cancelar</button>
        <button type="button" className={btnPrimario} onClick={guardar}>Guardar</button>
      </div>
    </Modal>
  );
}
