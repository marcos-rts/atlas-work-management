import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { listActivities, listProjects, getOperationalAttention } from "@/integrations/api/domain";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts";
import { ACTIVITY_STATUSES, PRIORITIES, labelOf } from "@/lib/constants";
import {
  Clock,
  AlertTriangle,
  FolderKanban,
  PlayCircle,
  Flame,
  type LucideIcon,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard - Atlas" }] }),
  component: Dashboard,
});

const COLORS = ["#386b5b", "#c27b48", "#547b91", "#c29a42", "#a8594e", "#64766e", "#8a6e87"];

function Dashboard() {
  const { data: activities = [] } = useQuery({
    queryKey: ["activities", "all"],
    queryFn: () => listActivities(),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["projects", "all"],
    queryFn: listProjects,
  });

  const { data: attention, isLoading: attentionLoading } = useQuery({
    queryKey: ["attention", "operational"],
    queryFn: getOperationalAttention,
  });

  const now = Date.now();
  const open = activities.filter((a) => ["backlog", "planejada"].includes(a.status)).length;
  const inProgress = activities.filter((a) =>
    ["em_desenvolvimento", "em_homologacao"].includes(a.status),
  ).length;
  const overdue = activities.filter(
    (a) => a.due_at && new Date(a.due_at).getTime() < now && a.status !== "concluida",
  ).length;
  const blocked = activities.filter((a) => a.status === "bloqueada").length;
  const dueToday = activities.filter((a) => {
    if (!a.due_at) return false;
    const due = new Date(a.due_at);
    const today = new Date(now);
    return (
      due.toISOString().slice(0, 10) === today.toISOString().slice(0, 10) &&
      a.status !== "concluida"
    );
  }).length;
  const activeProjects = projects.filter((p) => p.status === "em_andamento").length;

  const byStatus = ACTIVITY_STATUSES.map((s) => ({
    name: s.label,
    value: activities.filter((a) => a.status === s.value).length,
  }));
  const byPriority = PRIORITIES.map((p) => ({
    name: p.label,
    value: activities.filter((a) => a.priority === p.value).length,
  }));
  const byCategory = Object.entries(
    activities.reduce<Record<string, number>>((acc, a) => {
      const k = a.category ?? "Sem categoria";
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([name, value]) => ({ name, value }));

  const monthly: Record<string, number> = {};
  activities.forEach((a) => {
    if (a.status === "concluida" && a.completed_at) {
      const d = new Date(a.completed_at);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthly[k] = (monthly[k] ?? 0) + 1;
    }
  });
  const monthlyData = Object.entries(monthly)
    .sort()
    .map(([name, value]) => ({ name, value }));

  const operational = attention?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">Visão geral</h1>
            <p className="text-sm text-muted-foreground">O que precisa da sua atenção hoje.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/activities"
              className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Abrir atividades
            </Link>
            <Link
              to="/projects"
              className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ver projetos
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Stat icon={Clock} label="Abertas" value={open} />
        <Stat icon={PlayCircle} label="Em andamento" value={inProgress} color="text-info" />
        <Stat icon={AlertTriangle} label="Atrasadas" value={overdue} color="text-destructive" />
        <Stat icon={Flame} label="Bloqueadas" value={blocked} color="text-destructive" />
        <Stat icon={AlertTriangle} label="Vencem hoje" value={dueToday} color="text-warning" />
        <Stat icon={FolderKanban} label="Projetos ativos" value={activeProjects} />
      </div>

      <ChartCard
        title={`Precisa de atenção${operational.length ? ` (${operational.length})` : ""}`}
      >
        <div className="space-y-3">
          {operational.map((item) => (
            <div key={item.id} className="rounded-lg border border-border bg-background p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-medium">{item.name}</div>
                  <div className="mt-1 text-sm text-muted-foreground">
                    {item.action || item.reason}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    className={`border-0 text-[10px] ${
                      item.severity === "high"
                        ? "bg-destructive/10 text-destructive"
                        : item.severity === "medium"
                          ? "bg-warning/20 text-warning-foreground"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {item.severity === "high"
                      ? "Urgente"
                      : item.severity === "medium"
                        ? "Atenção"
                        : "Normal"}
                  </Badge>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span>{labelOf(ACTIVITY_STATUSES, item.status)}</span>
                <span>Prioridade {labelOf(PRIORITIES, item.priority)}</span>
                {item.due_at && <span>Prazo {new Date(item.due_at).toLocaleDateString()}</span>}
              </div>
            </div>
          ))}
          {operational.length === 0 && (
            <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              {attentionLoading
                ? "Carregando atividades…"
                : "Tudo em dia. Nenhuma atividade precisa de atenção agora."}
            </div>
          )}
        </div>
      </ChartCard>

      <details className="group rounded-lg border bg-card">
        <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium hover:bg-muted/40">
          Ver gráficos e tendências{" "}
          <span className="float-right text-muted-foreground group-open:rotate-180">⌄</span>
        </summary>
        <div className="grid gap-4 border-t p-4 md:grid-cols-2">
          <ChartCard title="Atividades por status">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={byStatus}>
                <CartesianGrid stroke="hsl(0 0% 100% / 0.05)" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-muted-foreground"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-muted-foreground"
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="value" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Atividades por prioridade">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={byPriority}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={90}
                  innerRadius={50}
                >
                  {byPriority.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Atividades por categoria">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={byCategory} layout="vertical">
                <CartesianGrid stroke="hsl(0 0% 100% / 0.05)" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  width={120}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="value" fill="var(--color-chart-3)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Evolução mensal - concluídas">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={monthlyData}>
                <CartesianGrid stroke="hsl(0 0% 100% / 0.05)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "currentColor" }} />
                <YAxis tick={{ fontSize: 11, fill: "currentColor" }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="var(--color-chart-1)"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </details>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  color = "text-foreground",
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  color?: string;
}) {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">{label}</span>
          <Icon className={`h-3.5 w-3.5 ${color}`} />
        </div>
        <div className={`mt-1 font-display text-2xl font-semibold ${color}`}>{value}</div>
      </CardContent>
    </Card>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
