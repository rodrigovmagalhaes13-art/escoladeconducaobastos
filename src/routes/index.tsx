import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteNav, SiteFooter } from "@/components/site-nav";
import heroImg from "@/assets/hero-bastos-bright.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Escola de Condução Bastos — Porto" },
      { name: "description", content: "Escola de Condução Bastos no Porto: aulas teóricas e práticas, categorias A1, A2, B, C e CE. Marque as suas aulas na Área de Aluno." },
      { property: "og:title", content: "Escola de Condução Bastos — Porto" },
      { property: "og:description", content: "Escola de Condução Bastos no Porto: aulas teóricas e práticas, categorias A1, A2, B, C e CE. Marque as suas aulas na Área de Aluno." },

      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <div className="bg-background text-foreground">
      <SiteNav />

      {/* Hero */}
      <section className="relative flex min-h-[560px] flex-col justify-center px-6 pb-14 pt-28 sm:min-h-[620px] md:min-h-[720px] md:justify-end md:pb-20 lg:min-h-[calc(100dvh-1px)] lg:pb-24 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img src={heroImg} alt="" className="w-full h-full object-cover object-[58%_center] md:object-center" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-background/25" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto w-full animate-fade-up">
          <span className="font-mono text-primary text-xs uppercase tracking-[0.3em] block mb-4 md:mb-6">Porto · Desde 1956</span>
          <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl xl:text-9xl font-extrabold tracking-tighter mb-6 md:mb-8 text-balance leading-[0.9]">
            Escola de<br />Condução<br />Bastos.
          </h1>
          <div className="flex flex-wrap gap-3 md:gap-4">
            <Link to="/auth" className="px-6 md:px-10 py-4 md:py-5 bg-primary text-white font-bold uppercase tracking-widest text-xs md:text-sm hover:brightness-110 transition-all">
              Área de Aluno
            </Link>
            <Link to="/auth" search={{ area: "escola" }} className="px-6 md:px-10 py-4 md:py-5 bg-foreground text-white font-bold uppercase tracking-widest text-xs md:text-sm hover:opacity-90 transition-all">
              Área da Escola
            </Link>
          </div>
        </div>
      </section>


      {/* História */}
      <section id="sobre" className="py-32 px-6 bg-foreground text-background">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-20 items-center">
          <div>
            <span className="font-mono text-primary text-xs uppercase tracking-[0.3em] block mb-6">Legado & Rigor</span>
            <h2 className="text-5xl font-extrabold tracking-tighter mb-8">Sete décadas a guiar o Porto.</h2>
            <div className="space-y-6 text-lg text-background/70 font-light leading-relaxed">
              <p>Fundada no Porto em 1956, a Escola de Condução Bastos nasceu da premissa de que conduzir não é apenas uma licença — é uma responsabilidade técnica elevada ao estatuto de arte.</p>
              <p>Hoje somos referência em Portugal pela frota moderna e por uma equipa de instrutores dedicada à performance e à segurança máxima dos nossos alunos.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-px bg-background/10">
            {[
              ["70+", "Anos de experiência"],
              ["4", "Instrutores certificados"],
              ["96%", "Taxa de aprovação"],
              ["12k+", "Cartas emitidas"],
            ].map(([v, l]) => (
              <div key={l} className="bg-foreground p-10">
                <div className="text-5xl font-extrabold tracking-tighter">{v}</div>
                <div className="mt-3 font-mono text-[10px] uppercase tracking-widest text-background/60">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categorias */}
      <section id="categorias" className="py-32 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-end mb-16">
            <h2 className="text-5xl font-extrabold tracking-tighter">Categorias</h2>
            <span className="font-mono text-xs text-muted-foreground">[ CARTAS DISPONÍVEIS ]</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-border border border-border">
            {[
              { code: "A1", title: "Motociclos Ligeiros", desc: "A categoria A1 destina-se a jovens a partir dos 16 anos de idade. Esta habilitação permite conduzir motociclos com cilindrada até 125 cm³, potência máxima de 11 kW (15 cv) e uma relação peso/potência que não exceda 0,1 kW/kg. É a escolha ideal para quem procura uma solução de mobilidade urbana económica, ágil e autónoma no início da adolescência.", idade: "16" },
              { code: "A2", title: "Motociclos Médios", desc: "A categoria A2 pode ser obtida a partir dos 18 anos de idade. Permite conduzir motociclos com uma potência máxima até 35 kW (47 cv) e uma relação peso/potência que não ultrapasse 0,2 kW/kg. O veículo não pode ser derivado de uma versão com mais do dobro da sua potência. Esta categoria representa o passo intermédio perfeito para quem quer evoluir para motociclos de média cilindrada antes de ter acesso às motas mais potentes.", idade: "18" },
              { code: "B", title: "Ligeiros", desc: "A categoria B é a carta de condução mais comum e exige a idade mínima de 18 anos. Habilita a conduzir automóveis ligeiros de passageiros ou de mercadorias com massa máxima autorizada (peso bruto) até 3500 kg, concebidos para transportar no máximo 8 passageiros além do condutor. Também permite acoplar um reboque ligeiro até 750 kg, conduzir quadriciclos e, para quem tem mais de 25 anos, motociclos da categoria A1.", idade: "18" },
              { code: "C", title: "Pesados de Mercadorias", desc: "A categoria C exige a idade mínima de 21 anos. Esta carta habilita a conduzir automóveis pesados de mercadorias com peso bruto superior a 3500 kg, sem limite máximo de peso. O condutor pode ainda acoplar ao camião um reboque ligeiro desde que o peso bruto deste não ultrapasse os 750 kg. É a categoria fundamental para quem quer iniciar uma carreira no setor do transporte rodoviário de mercadorias nacional ou internacional.", idade: "21" },
              { code: "CE", title: "Pesados com Reboque", desc: "A categoria CE destina-se a condutores que já possuem a carta C e exige os mesmos requisitos de idade. Esta habilitação permite conduzir conjuntos de veículos acoplados compostos por um veículo trator da categoria C e um reboque ou semirreboque com peso bruto superior a 750 kg. É vulgarmente conhecida como a carta de \"TIR\" ou de \"camiões articulados\" (pesados com o chamado \"atrelado\"), sendo obrigatória para operar os grandes veículos de transporte de longo curso em logística.", idade: "21" },
            ].map((c, i) => (


              <div key={c.code} className="bg-background p-10 hover:bg-secondary transition-colors group">
                <span className="font-mono text-primary text-sm">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="text-4xl font-extrabold mt-4 mb-2 tracking-tighter">Cat. {c.code}</h3>
                <p className="text-sm font-medium mb-3 text-muted-foreground">{c.title}</p>
                <p className="text-sm text-muted-foreground mb-6">{c.desc}</p>
                <div className="pt-4 border-t border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  Idade Mín. {c.idade}
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* Contactos + Mapa */}
      <section id="contactos" className="py-32 px-6 bg-secondary border-t border-border">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-16">
          <div className="space-y-12">
            <div>
              <h2 className="text-5xl font-extrabold tracking-tighter mb-4">Visite-nos.</h2>
              <p className="text-muted-foreground text-lg">No coração do Porto.</p>
            </div>
            <div>
              <h4 className="font-mono text-xs uppercase tracking-widest text-primary mb-4">Horário de Funcionamento</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between border-b border-border pb-2">
                  <span>Segunda — Sexta</span><span className="font-bold font-mono">09:00 — 20:00</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span>Sábado</span><span className="font-bold font-mono">09:00 — 13:00</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2 text-muted-foreground">
                  <span>Domingo</span><span className="font-mono uppercase text-[10px] tracking-widest">Encerrado</span>
                </div>
              </div>
            </div>
            <div>
              <h4 className="font-mono text-xs uppercase tracking-widest text-primary mb-4">Localização</h4>
              <p className="text-xl font-bold">Av. de Fernão de Magalhães, 15</p>
              <p className="text-muted-foreground">4300-190 Porto, Portugal</p>
            </div>
            <div>
              <h4 className="font-mono text-xs uppercase tracking-widest text-primary mb-4">Contacto Directo</h4>
              <p className="text-3xl font-extrabold tracking-tighter">+351 916 898 946</p>
              <p className="text-muted-foreground mt-1">ecbastos@gmail.com</p>
            </div>
          </div>
          <div className="h-[600px] w-full border border-border overflow-hidden">
            <iframe
              title="Mapa Escola de Condução Bastos"
              src="https://maps.google.com/maps?q=Av.+de+Fern%C3%A3o+de+Magalh%C3%A3es+15+4300-190+Porto&t=&z=16&ie=UTF8&iwloc=&output=embed"
              className="w-full h-full grayscale"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
