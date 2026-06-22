import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { listActivities, listProjects } from "@/integrations/api/domain";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard - Atlas" }] }),
  component: Dashboard,
});

const COLORS = ["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#64748b", "#ec4899"];

function Dashboard() {
  const { data: activities = [] } = useQuery({
    queryKey: ["activities", "all"],
    queryFn: listActivities,
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["projects", "all"],
    queryFn: listProjects,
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Visão geral das atividades e projetos.</p>
      </div>

      <div className="grid gap-3 grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
        <Stat icon={Activity} label="Total" value={total} />
        <Stat icon={Clock} label="Abertas" value={open} />
        <Stat icon={PlayCircle} label="Em andamento" value={inProgress} color="text-info" />
        <Stat icon={CheckCircle2} label="Concluídas" value={done} color="text-success" />
        <Stat icon={AlertTriangle} label="Atrasadas" value={overdue} color="text-destructive" />
        <Stat icon={FolderKanban} label="Projetos ativos" value={activeProjects} />
        <Stat
          icon={CheckCircle2}
          label="Projetos concluídos"
          value={doneProjects}
          color="text-success"
        />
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
                  background: "oklch(0.21 0.014 270)",
                  border: "1px solid oklch(0.27 0.014 270)",
                  borderRadius: 8,
                }}
              />
              <Bar dataKey="value" fill="oklch(0.66 0.18 277)" radius={[4, 4, 0, 0]} />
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
                  background: "oklch(0.21 0.014 270)",
                  border: "1px solid oklch(0.27 0.014 270)",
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
                  background: "oklch(0.21 0.014 270)",
                  border: "1px solid oklch(0.27 0.014 270)",
                  borderRadius: 8,
                }}
              />
              <Bar dataKey="value" fill="oklch(0.7 0.14 230)" radius={[0, 4, 4, 0]} />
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
                  background: "oklch(0.21 0.014 270)",
                  border: "1px solid oklch(0.27 0.014 270)",
                  borderRadius: 8,
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="oklch(0.68 0.16 155)"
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
