import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { getCurrentUser } from "@/integrations/api/auth";
import { Activity, BarChart3, GitBranch, KanbanSquare, Shield, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Atlas — trabalho em curso" },
      {
        name: "description",
        content: "Projetos, atividades e decisões operacionais em um só lugar.",
      },
    ],
  }),
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const user = await getCurrentUser();
    if (user) throw redirect({ to: "/activities" });
  },
  component: Landing,
});

const features = [
  {
    number: "01",
    icon: KanbanSquare,
    title: "Fluxo visível",
    desc: "Acompanhe cada atividade do backlog à conclusão, em quadro ou lista.",
  },
  {
    number: "02",
    icon: Activity,
    title: "Prioridade explicável",
    desc: "Urgência, impacto e prioridade ajudam a decidir o que vem primeiro.",
  },
  {
    number: "03",
    icon: BarChart3,
    title: "Contexto de operação",
    desc: "Prazos, bloqueios e andamento aparecem junto do trabalho.",
  },
  {
    number: "04",
    icon: GitBranch,
    title: "Projetos conectados",
    desc: "Relacione entregas a projetos, solicitantes e referências do GitHub.",
  },
  {
    number: "05",
    icon: Shield,
    title: "Acesso por função",
    desc: "Papéis de usuário organizam o acesso a dados e ferramentas de gestão.",
  },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-3" aria-label="Atlas, início">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary font-display text-lg font-extrabold text-primary-foreground">
              A
            </span>
            <span>
              <span className="block font-display text-base font-extrabold tracking-tight">
                atlas
              </span>
              <span className="block text-[9px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                gestão de trabalho
              </span>
            </span>
          </Link>
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link to="/auth">
              Acessar ambiente <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-16 sm:px-8 md:gap-16 md:pb-28 md:pt-24 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="mb-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
              <span className="h-px w-8 bg-primary" />
              Projetos · atividades · operação
            </div>
            <h1 className="max-w-3xl font-display text-[clamp(3rem,7vw,5.7rem)] font-bold leading-[0.99] tracking-[-0.065em]">
              Trabalho em curso.
              <br />
              <span className="text-primary">Sem pontos cegos.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              O Atlas reúne projetos, demandas e responsáveis em um espaço de trabalho claro — para
              saber o que está andando, o que travou e o que pede atenção.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="h-11 px-6">
                <Link to="/auth">
                  Entrar no Atlas <ArrowUpRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <a
                href="#recursos"
                className="rounded-md px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                Conhecer recursos
              </a>
            </div>
            <div className="mt-12 flex items-center gap-3 border-t border-border pt-5 text-xs text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-success" />
              Projetado para acompanhar o trabalho real, do pedido à entrega.
            </div>
          </div>

          <div aria-hidden="true" className="relative mx-auto w-full max-w-[520px]">
            <div className="absolute -left-5 -top-5 h-24 w-24 border-l border-t border-primary/30" />
            <div className="relative overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                  <div className="font-display text-sm font-bold">Pulso da operação</div>
                  <div className="mt-1 text-[10px] text-muted-foreground">PRÉVIA ILUSTRATIVA</div>
                </div>
                <span className="rounded-md bg-accent px-2.5 py-1 text-[10px] font-semibold text-accent-foreground">
                  12 em andamento
                </span>
              </div>
              <div className="grid grid-cols-3 border-b border-border">
                {[
                  ["Abertas", "28"],
                  ["Em curso", "12"],
                  ["Atenção", "03"],
                ].map(([label, value], index) => (
                  <div key={label} className={`px-4 py-5 ${index ? "border-l border-border" : ""}`}>
                    <div className="font-mono text-[10px] text-muted-foreground">{label}</div>
                    <div className="mt-2 font-display text-3xl font-bold tracking-tight">
                      {value}
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-0 px-5">
                {[
                  ["OPS-214", "Revisar fluxo de aprovação", "Em homologação", "bg-info"],
                  ["PLAT-087", "Ajustar integração de dados", "Bloqueada", "bg-destructive"],
                  ["PROD-156", "Publicar novo catálogo", "Em desenvolvimento", "bg-primary"],
                ].map(([code, title, status, dot]) => (
                  <div
                    key={code}
                    className="flex items-center gap-3 border-b border-border py-4 last:border-0"
                  >
                    <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold">{title}</span>
                      <span className="mt-1 block font-mono text-[9px] text-muted-foreground">
                        {code}
                      </span>
                    </span>
                    <span className="hidden text-[10px] text-muted-foreground sm:block">
                      {status}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between bg-muted/70 px-5 py-3 text-[10px] text-muted-foreground">
                <span>Prioridades, prazos e responsáveis no mesmo lugar</span>
                <span className="font-mono">ATLAS / 01</span>
              </div>
            </div>
            <div className="absolute -bottom-4 -right-3 -z-0 h-20 w-20 border-b border-r border-warning/70" />
          </div>
        </section>

        <section id="recursos" className="border-y border-border bg-card/60">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-20">
            <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                  Feito para a rotina
                </div>
                <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                  Menos troca de contexto.
                  <br className="hidden sm:block" /> Mais continuidade.
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-6 text-muted-foreground">
                Uma leitura compartilhada do trabalho, com detalhes suficientes para agir e sem
                esconder o que precisa ser resolvido.
              </p>
            </div>
            <div className="grid border-y border-border sm:grid-cols-2 lg:grid-cols-5">
              {features.map((feature, index) => (
                <article
                  key={feature.number}
                  className={`min-h-44 border-b border-border p-5 last:border-b-0 sm:border-r sm:p-6 lg:border-b-0 ${
                    index === 4 ? "sm:border-r-0 lg:border-r-0" : ""
                  } ${index === 1 ? "lg:border-r" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {feature.number}
                    </span>
                    <feature.icon className="h-4 w-4 text-primary" strokeWidth={1.8} />
                  </div>
                  <h3 className="mt-7 font-display text-base font-bold">{feature.title}</h3>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">{feature.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-7 text-[11px] text-muted-foreground sm:px-8">
        <span>Atlas · Gestão de trabalho</span>
        <span>Projetos e operação em perspectiva.</span>
      </footer>
    </div>
  );
}
