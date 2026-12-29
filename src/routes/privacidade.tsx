import { createFileRoute } from "@tanstack/react-router";
import { SiteNav, SiteFooter } from "@/components/site-nav";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Política de Privacidade — Escola de Condução Bastos" },
      { name: "description", content: "Como a Escola de Condução Bastos recolhe, utiliza e protege os dados pessoais dos alunos na sua plataforma." },
      { property: "og:title", content: "Política de Privacidade — Escola de Condução Bastos" },
      { property: "og:description", content: "Como recolhemos, utilizamos e protegemos os seus dados pessoais." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacidade,
});

const SECCOES: [string, string[]][] = [
  ["1. Responsável pelo tratamento", [
    "A Escola de Condução Bastos, com instalações na Av. de Fernão de Magalhães, 15, 4300-190 Porto, é a responsável pelo tratamento dos dados pessoais recolhidos nesta plataforma.",
    "Contacto para questões de privacidade: ecbastos@gmail.com · +351 916 898 946.",
  ]],
  ["2. Dados que recolhemos", [
    "Dados de conta: nome completo, email e palavra-passe (guardada de forma cifrada; nunca temos acesso ao seu valor).",
    "Dados de inscrição mantidos pela secretaria: NIF, contactos, morada, categoria de carta, número de aluno e instrutor atribuído.",
    "Dados de formação: aulas marcadas e realizadas, faltas, observações dos instrutores, progresso e resultados de exames.",
    "Recolhemos apenas os dados necessários à gestão da sua formação.",
  ]],
  ["3. Finalidades e fundamento", [
    "Gestão da inscrição e da formação, marcação de aulas e comunicação de avisos — com fundamento na execução do contrato de ensino da condução.",
    "Cumprimento de obrigações legais aplicáveis às escolas de condução.",
    "Não utilizamos os seus dados para publicidade nem os vendemos a terceiros.",
  ]],
  ["4. Quem tem acesso", [
    "Cada aluno vê apenas os seus próprios dados.",
    "Os instrutores veem apenas os dados necessários dos alunos e aulas que lhes estão atribuídos.",
    "A secretaria e a administração acedem aos dados necessários para gerir a escola.",
    "A plataforma é alojada por prestadores de serviços tecnológicos que atuam por nossa conta e segundo as nossas instruções.",
  ]],
  ["5. Conservação", [
    "Os dados são conservados durante a formação e, depois disso, pelos prazos exigidos por lei. Findos esses prazos são eliminados ou anonimizados.",
  ]],
  ["6. Os seus direitos", [
    "Pode pedir o acesso, a retificação, o apagamento, a limitação ou a portabilidade dos seus dados, e opor-se ao tratamento, através dos contactos acima.",
    "Tem também o direito de apresentar reclamação à Comissão Nacional de Proteção de Dados (www.cnpd.pt).",
  ]],
  ["7. Segurança", [
    "O acesso à plataforma é feito com autenticação, as ligações são cifradas e as permissões são verificadas no servidor em cada pedido.",
  ]],
  ["8. Cookies", [
    "A plataforma utiliza apenas o armazenamento estritamente necessário para manter a sua sessão iniciada.",
  ]],
];

function Privacidade() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <article className="pt-32 pb-20 px-6 max-w-3xl mx-auto">
        <span className="font-mono text-primary text-xs uppercase tracking-[0.3em] block mb-4">RGPD</span>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tighter mb-10">Política de Privacidade</h1>
        <div className="space-y-10">
          {SECCOES.map(([titulo, paragrafos]) => (
            <section key={titulo}>
              <h2 className="text-xl font-extrabold tracking-tight mb-3">{titulo}</h2>
              <div className="space-y-3 text-muted-foreground leading-relaxed">
                {paragrafos.map((p) => <p key={p}>{p}</p>)}
              </div>
            </section>
          ))}
        </div>
      </article>
      <SiteFooter />
    </div>
  );
}
