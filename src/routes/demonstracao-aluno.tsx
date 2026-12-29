import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, CalendarClock, Car, Hourglass, Info } from "lucide-react";
import { Barra, Cartao, EstadoBadge, ExameBadge, Stat, btnSecundario } from "@/components/ui-bastos";
import { calcularProgresso } from "@/lib/progresso";

export const Route = createFileRoute("/demonstracao-aluno")({
  head: () => ({
    meta: [
      { title: "Demonstração do painel do aluno — Escola de Condução Bastos" },
      { name: "description", content: "Demonstração de teste do painel individual do aluno, apenas com informações fictícias e sem acesso a contas reais." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Demonstração do painel do aluno — Bastos" },
      { property: "og:description", content: "Exemplo de teste com aulas, instrutor e progresso fictícios. Não é uma conta real." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DemonstracaoAluno,
});

// Esta página não consulta contas, não inicia sessões e não permite alterações.
const aulasExemplo = [
  { id: "demo-1", tipo: "Prática", data: "4 jan. 2027", hora: "10:00", estado: "aceite" },
  { id: "demo-2", tipo: "Teórica", data: "5 jan. 2027", hora: "18:00", estado: "aceite" },
  { id: "demo-3", tipo: "Prática", data: "7 jan. 2027", hora: "11:00", estado: "pendente" },
] as const;

function DemonstracaoAluno() {
  const contagens = { teoricasRealizadas: 14, teoricasNecessarias: 28, praticasRealizadas: 16, praticasNecessarias: 32 };
  const progresso = calcularProgresso(contagens);
  return (
    <div className="min-h-screen bg-secondary text-foreground">
      <header className="bg-background border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <div className="min-w-0">
            <span className="text-xl font-extrabold uppercase tracking-tighter">Bastos</span>
            <p className="text-xs font-bold text-primary">Área de Aluno · Teste</p>
          </div>
          <Link to="/auth" search={{}} className={btnSecundario}>Sair da demonstração</Link>
        </div>
      </header>
      <main className="max-w-6xl mx-auto p-4 sm:p-8 space-y-6">
        <div role="note" className="border border-primary/30 bg-primary/10 p-4 flex gap-3">
          <Info className="size-5 text-primary shrink-0 mt-0.5" aria-hidden />
          <div className="min-w-0">
            <h2 className="font-bold text-sm">Demonstração apenas para este teste</h2>
            <p className="text-sm mt-1">Todos os nomes, aulas e informações abaixo são fictícios. Não está numa conta real e não pode marcar nem cancelar aulas aqui.</p>
            <p className="text-xs text-muted-foreground mt-2">As contas reais continuam a exigir confirmação do email e validação pela secretaria.</p>
          </div>
        </div>

        <div className="bg-foreground text-background p-6 sm:p-8">
          <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-background/60">Painel individual · Dados fictícios</span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tighter mt-2">Olá, Aluno.</h1>
          <p className="text-background/70 text-sm mt-2">Aqui acompanha a sua formação na Escola de Condução Bastos.</p>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 text-sm">
            {[
              ["Nome", "Aluno de Demonstração"],
              ["Categoria", "B"],
              ["N.º de aluno", "DEMO-001"],
              ["Instrutor", "João Exemplo"],
            ].map(([label, valor]) => (
              <div key={label} className="min-w-0">
                <dt className="font-mono text-[10px] uppercase tracking-widest text-background/50">{label}</dt>
                <dd className="font-bold break-words">{valor}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Stat label="Teóricas realizadas" valor={14} icon={BookOpen} nota="de 28" />
          <Stat label="Práticas realizadas" valor={16} icon={Car} nota="de 32" />
          <Stat label="Aulas em falta" valor={progresso.emFalta} icon={Hourglass} nota="14 teóricas · 16 práticas" />
          <Stat label="Aulas agendadas" valor={3} icon={CalendarClock} />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Cartao titulo="Próxima aula">
            <p className="text-2xl font-extrabold tracking-tighter">4 jan. 2027 · 10:00</p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="text-sm text-muted-foreground">Aula prática</span>
              <EstadoBadge estado="aceite" />
            </div>
            <p className="text-sm mt-4">Instrutor: <strong>João Exemplo</strong></p>
          </Cartao>
          <Cartao titulo="Progresso da formação" acao={<span className="text-2xl font-extrabold text-primary">{progresso.percentagem}%</span>}>
            <div className="space-y-4">
              <Barra label="Formação completa" valor={progresso.percentagem} max={100} />
              <Barra label="Aulas teóricas" valor={14} max={28} />
              <Barra label="Aulas práticas" valor={16} max={32} />
            </div>
          </Cartao>
          <Cartao titulo="Aulas agendadas">
            <ul className="divide-y divide-border">
              {aulasExemplo.map((aula) => (
                <li key={aula.id} className="py-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-bold">{aula.tipo}</p>
                    <p className="text-muted-foreground">{aula.data} · {aula.hora}</p>
                  </div>
                  <EstadoBadge estado={aula.estado} />
                </li>
              ))}
            </ul>
          </Cartao>
          <Cartao titulo="Exames">
            <ul className="divide-y divide-border">
              <li className="py-3 flex items-center justify-between gap-3 text-sm"><strong>Exame teórico</strong><ExameBadge estado="por_marcar" /></li>
              <li className="py-3 flex items-center justify-between gap-3 text-sm"><strong>Exame prático</strong><ExameBadge estado="por_marcar" /></li>
            </ul>
          </Cartao>
          <Cartao titulo="Histórico de aulas">
            <ul className="divide-y divide-border">
              <li className="py-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm"><span><strong>Prática</strong><br />28 dez. 2026 · 10:00</span><EstadoBadge estado="concluida" /></li>
              <li className="py-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm"><span><strong>Teórica</strong><br />22 dez. 2026 · 18:00</span><EstadoBadge estado="concluida" /></li>
            </ul>
          </Cartao>
          <Cartao titulo="Avisos e notificações">
            <p className="text-sm font-bold">Aula prática confirmada</p>
            <p className="text-sm text-muted-foreground mt-2">O instrutor João Exemplo aceitou a aula de 4 de janeiro às 10:00.</p>
            <p className="text-xs text-muted-foreground mt-4">Notificação fictícia para demonstrar o painel.</p>
          </Cartao>
        </div>
        <p className="text-center text-xs text-muted-foreground">Exemplo apenas de consulta. Para aceder aos seus dados reais, <Link to="/auth" search={{}} className="text-primary underline">inicie sessão com a sua conta confirmada</Link>.</p>
      </main>
    </div>
  );
}