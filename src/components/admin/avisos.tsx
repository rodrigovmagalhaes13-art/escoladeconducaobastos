import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAvisos } from "@/hooks/use-dados";
import { formatDataHora } from "@/lib/booking";
import { Campo, Cartao, Titulo, Vazio, btnMini, btnPerigo, btnPrimario, inputCls, rotulo } from "@/components/ui-bastos";
import { toast } from "sonner";

export function Avisos() {
  const qc = useQueryClient();
  const { data: avisos = [] } = useAvisos();
  const [titulo, setTitulo] = useState("");
  const [mensagem, setMensagem] = useState("");

  async function publicar() {
    if (!titulo.trim() || !mensagem.trim()) { toast.error("Indique o título e a mensagem."); return; }
    const { error } = await supabase.from("avisos").insert({ titulo: titulo.trim(), mensagem: mensagem.trim() });
    if (error) { toast.error(error.message); return; }
    setTitulo(""); setMensagem("");
    toast.success("Aviso publicado.");
    await qc.invalidateQueries({ queryKey: ["avisos"] });
  }
  async function apagar(id: string) {
    if (!window.confirm("Apagar este aviso?")) return;
    const { error } = await supabase.from("avisos").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    await qc.invalidateQueries({ queryKey: ["avisos"] });
  }

  return (
    <div>
      <Titulo titulo="Avisos" sub="Os avisos gerais aparecem a todos os alunos e instrutores. Para uma mensagem individual use «Notificar» na ficha do aluno." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-start">
        <Cartao titulo="Publicar aviso">
          <div className="space-y-3">
            <Campo label="Título"><input value={titulo} onChange={(e) => setTitulo(e.target.value)} className={inputCls} /></Campo>
            <Campo label="Mensagem"><textarea rows={5} value={mensagem} onChange={(e) => setMensagem(e.target.value)} className={inputCls} /></Campo>
            <button type="button" className={btnPrimario} onClick={publicar}>Publicar aviso</button>
          </div>
        </Cartao>
        <Cartao titulo="Avisos publicados">
          {avisos.length === 0 ? <Vazio>Sem avisos publicados.</Vazio> : (
            <ul className="divide-y divide-border">
              {avisos.map((a) => (
                <li key={a.id} className="py-3 grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-start">
                  <div className="min-w-0">
                    <div className="font-bold">{a.titulo}</div>
                    <p className="text-sm text-muted-foreground whitespace-pre-line">{a.mensagem}</p>
                    <div className={`${rotulo} mt-1`}>{formatDataHora(a.created_at)}</div>
                  </div>
                  <button type="button" className={`${btnPerigo} ${btnMini}`} onClick={() => apagar(a.id)}>Apagar</button>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>
    </div>
  );
}
