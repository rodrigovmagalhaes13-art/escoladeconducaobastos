import { createFileRoute, Link } from "@tanstack/react-router";
import { useFicha, useInstrutoresNomes } from "@/hooks/use-dados";
import { Perfil } from "@/components/perfil";
import { Cartao } from "@/components/ui-bastos";

export const Route = createFileRoute("/_authenticated/aluno/perfil")({
  component: Pagina,
});

function Pagina() {
  const { conta } = Route.useRouteContext();
  const { data: ficha } = useFicha(conta.userId);
  const { data: instrutores = [] } = useInstrutoresNomes();
  return (
    <Perfil conta={conta}>
      <Cartao titulo="Inscrição na escola" className="lg:col-span-2">
        <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          {[
            ["Categoria", ficha?.categoria ?? "—"],
            ["N.º de aluno", ficha?.numero_processo ?? "Por atribuir"],
            ["NIF", ficha?.nif ?? "—"],
            ["Instrutor", instrutores.find((i) => i.id === ficha?.instrutor_id)?.nome ?? "Por atribuir"],
          ].map(([l, v]) => (
            <div key={l}><dt className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{l}</dt><dd className="font-bold">{v}</dd></div>
          ))}
        </dl>
        <p className="text-xs text-muted-foreground mt-4">
          Estes dados são geridos pela secretaria. Consulte a <Link to="/privacidade" className="text-primary underline">política de privacidade</Link> para saber como tratamos os seus dados.
        </p>
      </Cartao>
    </Perfil>
  );
}
