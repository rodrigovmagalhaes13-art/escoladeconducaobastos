import { createFileRoute, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Clock, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { destinoPorPapel } from "@/lib/papeis";
import { btnPrimario, btnSecundario } from "@/components/ui-bastos";
import logoAsset from "@/assets/logo-bastos.png.asset.json";

export const Route = createFileRoute("/_authenticated/pendente")({
  head: () => ({ meta: [{ title: "Conta pendente — Escola de Condução Bastos" }, { name: "robots", content: "noindex" }] }),
  beforeLoad: ({ context }) => {
    if (context.conta.papel) throw redirect({ to: destinoPorPapel(context.conta.papel) });
  },
  component: Pendente,
});

function Pendente() {
  const { conta } = Route.useRouteContext();
  const router = useRouter();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const recusada = conta.estado === "recusada";

  async function sair() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-secondary grid place-items-center p-6">
      <div className="bg-background border border-border max-w-lg w-full p-8 text-center">
        <img src={logoAsset.url} alt="Escola de Condução Bastos" className="h-14 w-auto mx-auto mb-6" />
        {recusada ? <XCircle className="size-10 text-destructive mx-auto mb-4" aria-hidden /> : <Clock className="size-10 text-primary mx-auto mb-4" aria-hidden />}
        <h1 className="text-3xl font-extrabold tracking-tighter mb-3">
          {recusada ? "Registo não validado" : "Conta pendente de validação"}
        </h1>
        <p className="text-muted-foreground text-sm mb-2">
          {recusada
            ? "A secretaria não conseguiu confirmar a sua inscrição na escola. Contacte-nos para esclarecer a situação."
            : `Olá${conta.nome ? `, ${conta.nome}` : ""}. A secretaria vai confirmar a sua inscrição na escola. Assim que a conta for validada terá acesso à sua área.`}
        </p>
        <p className="text-sm font-bold mb-8">+351 916 898 946 · ecbastos@gmail.com</p>
        <div className="flex flex-wrap justify-center gap-3">
          {!recusada && <button type="button" className={btnPrimario} onClick={() => router.invalidate()}>Verificar novamente</button>}
          <button type="button" className={btnSecundario} onClick={sair}>Terminar sessão</button>
        </div>
      </div>
    </div>
  );
}
