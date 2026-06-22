import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { getCurrentUser } from "@/integrations/api/auth";
import { Activity, BarChart3, GitBranch, KanbanSquare, Shield, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Atlas - Gestão de Atividades e Projetos" },
      {
        name: "description",
        content:
          "Centralize, organize e audite todas as atividades dos seus projetos em um único lugar.",
      },
    ],
  }),
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const user = await getCurrentUser();
    if (user) throw redirect({ to: "/dashboard" });
  },
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/60">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <div className="grid h-7 w-7 place-items-center rounded-md bg-[image:var(--gradient-primary)] text-primary-foreground font-bold text-sm">
              A
            </div>
            <span className="font-display font-semibold tracking-tight">Atlas</span>
          </div>
          <Button asChild size="sm" variant="ghost">
            <Link to="/auth">Entrar</Link>
          </Button>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 pt-24 pb-20 text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/50 px-3 py-1 text-xs text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          Sistema de Gestão e Controle de Atividades
        </div>
        <h1 className="font-display text-5xl font-semibold tracking-tight md:text-6xl">
          A plataforma para times que
          <br />
          <span className="bg-[image:var(--gradient-primary)] bg-clip-text text-transparent">
            entregam com clareza.
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base text-muted-foreground">
          Centralize projetos, atividades e demandas. Rastreabilidade total, priorização inteligente
          e visibilidade do início ao fim - em uma interface rápida e densa.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/auth">Começar agora</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/auth">Já tenho conta</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3">
          {[
            {
              icon: KanbanSquare,
              title: "Kanban arrastável",
              desc: "Organize atividades por status com drag-and-drop fluido.",
            },
            {
              icon: Activity,
              title: "Score de prioridade",
              desc: "Cálculo automático combinando prioridade, urgência e impacto.",
            },
            {
              icon: BarChart3,
              title: "Dashboard executivo",
              desc: "Indicadores em tempo real por categoria, status e responsável.",
            },
            {
              icon: GitBranch,
              title: "Integração GitHub",
              desc: "Vincule issues e pull requests diretamente nas atividades.",
            },
            {
              icon: Shield,
              title: "Controle de acesso",
              desc: "RBAC com perfis Administrador, Gestor e Usuário.",
            },
            {
              icon: Zap,
              title: "Rápido por padrão",
              desc: "Construído para uso intenso, no estilo Linear.",
            },
          ].map((f) => (
            <div key={f.title} className="bg-card p-6">
              <f.icon className="h-5 w-5 text-primary" />
              <h3 className="mt-4 font-display font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
