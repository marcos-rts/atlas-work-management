import { createFileRoute } from "@tanstack/react-router";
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
import { ACTIVITY_STATUSES, PRIORITIES } from "@/lib/constants";
import {
  Activity,
  Clock,
  AlertTriangle,
  CheckCircle2,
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

  const { data: attention } = useQuery({
    queryKey: ["attention", "operational"],
    queryFn: getOperationalAttention,
  });

  const now = Date.now();
  const total = activities.length;
  const open = activities.filter((a) => ["backlog", "planejada"].includes(a.status)).length;
  const inProgress = activities.filter((a) =>
    ["em_desenvolvimento", "em_homologacao"].includes(a.status),
  ).length;
  const done = activities.filter((a) => a.status === "concluida").length;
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
  const doneProjects = projects.filter((p) => p.status === "concluido").length;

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
        <h1 className="font-display text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Visão geral das atividades, projetos e fila operacional.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Stat icon={Activity} label="Total" value={total} />
        <Stat icon={Clock} label="Abertas" value={open} />
        <Stat icon={PlayCircle} label="Em andamento" value={inProgress} color="text-info" />
        <Stat icon={CheckCircle2} label="Concluídas" value={done} color="text-success" />
        <Stat icon={AlertTriangle} label="Atrasadas" value={overdue} color="text-destructive" />
        <Stat icon={Flame} label="Bloqueadas" value={blocked} color="text-destructive" />
        <Stat icon={AlertTriangle} label="Vencem hoje" value={dueToday} color="text-warning" />
        <Stat icon={FolderKanban} label="Projetos ativos" value={activeProjects} />
        <Stat
          icon={CheckCircle2}
          label="Projetos concluídos"
          value={doneProjects}
          color="text-success"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <ChartCard title="Fila de atenção operacional">
          <div className="grid gap-3 md:grid-cols-4">
            <MetricPill label="Bloqueados" value={attention?.blocked ?? 0} tone="destructive" />
            <MetricPill label="Vencidos" value={attention?.overdue ?? 0} tone="destructive" />
            <MetricPill label="Vencem hoje" value={attention?.due_today ?? 0} tone="warning" />
            <MetricPill label="Envelhecendo" value={attention?.aging ?? 0} tone="muted" />
          </div>
          <div className="mt-4 space-y-3">
            {operational.map((item) => (
              <div key={item.id} className="rounded-lg border border-border bg-background/60 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-medium">{item.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {item.reason} · {item.action}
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
                        ? "Crítico"
                        : item.severity === "medium"
                          ? "Atenção"
                          : "Normal"}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      ★ {item.attention_score}
                    </span>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-muted-foreground">
                  <span>Status: {item.status}</span>
                  <span>Prioridade: {item.priority}</span>
                  <span>Urgência: {item.urgency}</span>
                  <span>{item.days_open} dias aberto</span>
                  {item.escalation && <span>Escalonamento: {item.escalation}</span>}
                </div>
              </div>
            ))}
            {operational.length === 0 && (
              <div className="rounded-lg border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">
                Nenhum item exigindo atenção imediata.
              </div>
            )}
          </div>
        </ChartCard>

        <ChartCard title="Resumo de operação">
          <div className="grid gap-3 sm:grid-cols-2">
            <SummaryBox label="Fila de atenção" value={attention?.total ?? 0} />
            <SummaryBox label="Itens abertos" value={open} />
            <SummaryBox label="Atrasados" value={overdue} />
            <SummaryBox label="Concluídos" value={done} />
          </div>
          <div className="mt-4 space-y-2 text-sm text-muted-foreground">
            <p>
              A fila operacional prioriza bloqueios, vencidos hoje e itens envelhecidos para
              orientar o trabalho do dia.
            </p>
            <p>O score exibido na lista é explicável por status, prioridade, urgência e impacto.</p>
          </div>
        </ChartCard>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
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

function SummaryBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-background/60 p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function MetricPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "destructive" | "warning" | "muted";
}) {
  const toneClass =
    tone === "destructive"
      ? "border-destructive/25 bg-destructive/10 text-destructive"
      : tone === "warning"
        ? "border-warning/35 bg-warning/15 text-warning-foreground"
        : "border-border bg-background/60 text-foreground";

  return (
    <div className={`rounded-lg border p-3 ${toneClass}`}>
      <div className="text-[10px] uppercase tracking-wide opacity-80">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
    </div>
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
