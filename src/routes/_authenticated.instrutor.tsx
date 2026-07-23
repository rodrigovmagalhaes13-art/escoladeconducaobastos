import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/instrutor")({
  head: () => ({ meta: [{ title: "Área do Instrutor — Bastos" }] }),
  component: InstrutorArea,
});

type Aula = {
  id: string; data: string; hora: string; estado: string;
  aluno: { nome_completo: string; categoria: string } | null;
};

function InstrutorArea() {
  const [instrutorId, setInstrutorId] = useState<string | null>(null);
  const [aulas, setAulas] = useState<Aula[]>([]);
  const [filter, setFilter] = useState<"pendente" | "aceite" | "recusada" | "todos">("pendente");
  const [loading, setLoading] = useState(true);

  const carregar = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { data: inst } = await supabase.from("instrutores").select("id").eq("user_id", u.user.id).maybeSingle();
    if (!inst) { toast.error("Conta de instrutor não associada. Contacte o administrador."); setLoading(false); return; }
    setInstrutorId(inst.id);
    const { data } = await supabase.from("aulas")
      .select("id, data, hora, estado, aluno:alunos(nome_completo, categoria)")
      .eq("instrutor_id", inst.id).eq("tipo", "pratica")
      .order("data", { ascending: true }).order("hora", { ascending: true });
    setAulas((data ?? []) as unknown as Aula[]);
    setLoading(false);
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  async function acao(id: string, estado: "aceite" | "recusada") {
    const { error } = await supabase.from("aulas").update({ estado }).eq("id", id);
    if (error) { toast.error("Erro ao atualizar."); return; }
    toast.success(estado === "aceite" ? "Aula aceite." : "Aula recusada.");
    carregar();
  }

  const filtrados = aulas.filter((a) => filter === "todos" ? true : a.estado === filter);

  return (
    <main className="max-w-6xl mx-auto px-6 py-12">
      <h1 className="text-4xl font-extrabold tracking-tighter mb-2">A minha agenda</h1>
      <p className="text-muted-foreground text-sm mb-8">Pedidos e aulas práticas atribuídas a si.</p>

      <div className="flex gap-2 mb-6">
        {(["pendente", "aceite", "recusada", "todos"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-widest border ${
              filter === f ? "bg-foreground text-background border-foreground" : "border-border hover:bg-secondary"
            }`}>{f === "todos" ? "Todas" : f === "pendente" ? "Por aceitar" : f === "aceite" ? "Aceites" : "Recusadas"}</button>
        ))}
      </div>

      {loading ? <p className="text-muted-foreground">A carregar…</p> :
        filtrados.length === 0 ? <p className="text-muted-foreground">Nenhuma aula.</p> : (
        <div className="border border-border">
          <div className="grid grid-cols-12 gap-4 px-4 py-3 border-b border-border bg-secondary font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            <div className="col-span-4">Aluno</div><div className="col-span-2">Categoria</div>
            <div className="col-span-2">Data</div><div className="col-span-1">Hora</div>
            <div className="col-span-1">Estado</div><div className="col-span-2 text-right">Ações</div>
          </div>
          {filtrados.map((a) => (
            <div key={a.id} className="grid grid-cols-12 gap-4 px-4 py-4 border-b border-border last:border-0 items-center text-sm">
              <div className="col-span-4 font-medium">{a.aluno?.nome_completo ?? "—"}</div>
              <div className="col-span-2 font-mono text-xs">{a.aluno?.categoria ?? "—"}</div>
              <div className="col-span-2 font-mono text-xs">{a.data}</div>
              <div className="col-span-1 font-mono text-xs">{a.hora.slice(0, 5)}</div>
              <div className="col-span-1"><EstadoBadge estado={a.estado} /></div>
              <div className="col-span-2 flex justify-end gap-2">
                {a.estado === "pendente" && (
                  <>
                    <button onClick={() => acao(a.id, "aceite")}
                      className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest bg-green-600 text-white hover:brightness-110">Aceitar</button>
                    <button onClick={() => acao(a.id, "recusada")}
                      className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest bg-destructive text-destructive-foreground hover:brightness-110">Recusar</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

export function EstadoBadge({ estado }: { estado: string }) {
  const map: Record<string, string> = {
    pendente: "bg-yellow-100 text-yellow-800",
    aceite: "bg-green-100 text-green-800",
    recusada: "bg-red-100 text-red-800",
    concluida: "bg-blue-100 text-blue-800",
    cancelada: "bg-gray-100 text-gray-800",
  };
  return <span className={`px-2 py-0.5 text-[10px] font-mono uppercase tracking-widest ${map[estado] ?? ""}`}>{estado}</span>;
}
