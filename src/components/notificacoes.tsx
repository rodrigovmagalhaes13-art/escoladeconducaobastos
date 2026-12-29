import { useQueryClient } from "@tanstack/react-query";
import { Bell, Megaphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAvisos, useNotificacoes } from "@/hooks/use-dados";
import { formatDataHora } from "@/lib/booking";
import { Cartao, Titulo, Vazio, btnSecundario } from "@/components/ui-bastos";
import { toast } from "sonner";

export function Notificacoes({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: notifs = [], isLoading } = useNotificacoes(userId);
  const { data: avisos = [] } = useAvisos();
  const naoLidas = notifs.filter((n) => !n.lida).length;

  async function marcar(ids: string[]) {
    if (ids.length === 0) return;
    const { error } = await supabase.from("notificacoes").update({ lida: true }).in("id", ids);
    if (error) { toast.error("Não foi possível atualizar."); return; }
    await qc.invalidateQueries({ queryKey: ["notificacoes"] });
  }

  return (
    <div>
      <Titulo titulo="Notificações" sub={naoLidas > 0 ? `${naoLidas} por ler` : "Está tudo lido."}
        acao={naoLidas > 0 ? <button type="button" className={btnSecundario} onClick={() => marcar(notifs.filter((n) => !n.lida).map((n) => n.id))}>Marcar todas como lidas</button> : undefined} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Cartao titulo="As minhas notificações">
          {isLoading ? <p className="text-sm text-muted-foreground">A carregar…</p> : notifs.length === 0 ? <Vazio>Ainda não tem notificações.</Vazio> : (
            <ul className="divide-y divide-border">
              {notifs.map((n) => (
                <li key={n.id} className="py-3 grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 items-start">
                  <Bell className={`size-4 mt-0.5 ${n.lida ? "text-muted-foreground" : "text-primary"}`} aria-hidden />
                  <div className="min-w-0">
                    <div className={`text-sm ${n.lida ? "font-medium text-muted-foreground" : "font-bold"}`}>{n.titulo}</div>
                    {n.mensagem && <p className="text-sm text-muted-foreground">{n.mensagem}</p>}
                    <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mt-1">{formatDataHora(n.created_at)}</div>
                  </div>
                  {!n.lida && <button type="button" className="text-xs text-primary underline shrink-0" onClick={() => marcar([n.id])}>Marcar como lida</button>}
                </li>
              ))}
            </ul>
          )}
        </Cartao>
        <Cartao titulo="Avisos da escola">
          {avisos.length === 0 ? <Vazio>Sem avisos.</Vazio> : (
            <ul className="space-y-4">
              {avisos.map((a) => (
                <li key={a.id} className="border-l-2 border-primary pl-3">
                  <div className="flex items-center gap-2 text-sm font-bold"><Megaphone className="size-4 text-primary shrink-0" aria-hidden />{a.titulo}</div>
                  <p className="text-sm text-muted-foreground whitespace-pre-line">{a.mensagem}</p>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mt-1">{formatDataHora(a.created_at)}</div>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>
    </div>
  );
}
