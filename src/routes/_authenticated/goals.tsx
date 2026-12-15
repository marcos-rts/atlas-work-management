import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { BarChart3, Pencil, Plus, Target, Trash2 } from "lucide-react";
import {
  listGoals,
  createGoal,
  updateGoal,
  deleteGoal,
  getGoalsDashboard,
  type Goal,
  type GoalInput,
} from "@/integrations/api/goals";
import {
  listActivities,
  listProjects,
  type Activity,
  type Project,
} from "@/integrations/api/domain";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/confirm-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/error-message";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/goals")({
  head: () => ({ meta: [{ title: "Metas - Atlas" }] }),
  component: GoalsPage,
});

const statuses = [
  { value: "planejada", label: "Planejada" },
  { value: "em_andamento", label: "Em andamento" },
  { value: "concluida", label: "Concluída" },
  { value: "atrasada", label: "Atrasada" },
  { value: "cancelada", label: "Cancelada" },
];
const emptyForm = {
  name: "",
  description: "",
  unit: "unidade",
  target_value: "",
  current_value: "0",
  period_start: "",
  period_end: "",
  status: "planejada",
  owner_id: "",
  project_id: "",
  activity_id: "",
  notes: "",
};

function GoalsPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [filter, setFilter] = useState("all");
  const { data: goals = [], isLoading } = useQuery({ queryKey: ["goals"], queryFn: listGoals });
  const { data: dashboard } = useQuery({
    queryKey: ["goals-dashboard"],
    queryFn: getGoalsDashboard,
  });
  const { data: projects = [] } = useQuery({ queryKey: ["projects"], queryFn: listProjects });
  const { data: activities = [] } = useQuery({
    queryKey: ["activities"],
    queryFn: () => listActivities(),
  });
  const upsert = useMutation({
    mutationFn: async (payload: GoalInput) => {
      const linkedPayload = { ...payload, owner_id: payload.owner_id ?? user?.id ?? null };
      return editing ? updateGoal(editing.id, linkedPayload) : createGoal(linkedPayload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["goals-dashboard"] });
      setOpen(false);
      setEditing(null);
      toast.success("Meta salva");
    },
    onError: (e: unknown) => toast.error(getErrorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: deleteGoal,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["goals-dashboard"] });
      toast.success("Meta removida");
    },
    onError: (e: unknown) => toast.error(getErrorMessage(e)),
  });
  const visible = filter === "all" ? goals : goals.filter((goal) => goal.status === filter);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Metas</h1>
          <p className="text-sm text-muted-foreground">
            Acompanhe objetivos mensais, vínculos e percentual de atingimento.
          </p>
        </div>
        <Dialog
          open={open}
          onOpenChange={(value) => {
            setOpen(value);
            if (!value) setEditing(null);
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-1.5 h-4 w-4" />
              Nova meta
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editing ? "Editar meta" : "Nova meta"}</DialogTitle>
              <DialogDescription>
                Defina o que precisa ser alcançado, quanto e até quando.
              </DialogDescription>
            </DialogHeader>
            <GoalForm
              key={editing?.id ?? "new"}
              initial={editing}
              projects={projects}
              activities={activities}
              onSubmit={(payload) => upsert.mutate(payload)}
              loading={upsert.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-3 grid-cols-2 md:grid-cols-5">
        <Stat
          label="Total"
          value={dashboard?.total ?? goals.length}
          icon={<Target className="h-4 w-4" />}
        />
        <Stat label="Média atingida" value={`${Math.round(dashboard?.average_progress ?? 0)}%`} />
        <Stat label="Em andamento" value={dashboard?.in_progress ?? 0} />
        <Stat label="Concluídas" value={dashboard?.completed ?? 0} />
        <Stat label="Atrasadas" value={dashboard?.overdue ?? 0} />
      </div>
      <div className="flex items-center gap-2">
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="h-9 w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            {statuses.map((status) => (
              <SelectItem key={status.value} value={status.value}>
                {status.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">{visible.length} metas exibidas</span>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : visible.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Nenhuma meta cadastrada.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onEdit={() => {
                setEditing(goal);
                setOpen(true);
              }}
              onDelete={() => {
                remove.mutate(goal.id);
              }}
            />
          ))}
        </div>
      )}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-4 w-4" />
            Visão mensal
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {(dashboard?.by_month ?? []).map((month) => (
              <div key={month.month} className="flex items-center gap-3 text-sm">
                <span className="w-20 text-muted-foreground">{month.month}</span>
                <Progress value={month.average_progress} className="h-2 flex-1" />
                <span className="w-20 text-right tabular-nums">
                  {Math.round(month.average_progress)}%{" "}
                  <span className="text-muted-foreground">({month.total})</span>
                </span>
              </div>
            ))}
            {!dashboard?.by_month?.length && (
              <p className="text-sm text-muted-foreground">
                O histórico mensal aparecerá após o cadastro das metas.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="rounded-md bg-primary/10 p-2 text-primary">
          {icon ?? <Target className="h-4 w-4" />}
        </div>
        <div>
          <div className="text-xl font-semibold tabular-nums">{value}</div>
          <div className="text-xs text-muted-foreground">{label}</div>
        </div>
      </CardContent>
    </Card>
  );
}
function GoalCard({
  goal,
  onEdit,
  onDelete,
}: {
  goal: Goal;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const progress = Math.min(100, Math.max(0, Number(goal.progress_percent ?? 0)));
  const status = statuses.find((item) => item.value === goal.status)?.label ?? goal.status;
  return (
    <Card className="bg-card">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-medium">{goal.name}</div>
            <div className="text-xs text-muted-foreground">
              {goal.period_start} → {goal.period_end}
            </div>
          </div>
          <Badge variant="outline" className="shrink-0 text-[10px]">
            {status}
          </Badge>
        </div>
        {goal.description && (
          <p className="line-clamp-2 text-xs text-muted-foreground">{goal.description}</p>
        )}
        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span>
              {Number(goal.current_value)} / {Number(goal.target_value)} {goal.unit}
            </span>
            <span className="font-medium">{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} />
        </div>
        <div className="space-y-1 text-[10px] text-muted-foreground">
          {goal.owner_name && <div>Pessoa: {goal.owner_name}</div>}
          {goal.project_name && <div>Projeto: {goal.project_name}</div>}
          {goal.activity_name && <div>Atividade: {goal.activity_name}</div>}
        </div>
        <div className="flex justify-end gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            aria-label={`Editar meta ${goal.name}`}
            onClick={onEdit}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <ConfirmAction
            title={`Excluir “${goal.name}”?`}
            description="A meta será removida permanentemente. Essa ação não pode ser desfeita."
            onConfirm={onDelete}
            trigger={
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-destructive"
                aria-label={`Excluir meta ${goal.name}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}

function GoalForm({
  initial,
  projects,
  activities,
  onSubmit,
  loading,
}: {
  initial: Goal | null;
  projects: Project[];
  activities: Activity[];
  onSubmit: (payload: GoalInput) => void;
  loading: boolean;
}) {
  const [form, setForm] = useState(() =>
    initial
      ? {
          name: initial.name,
          description: initial.description ?? "",
          unit: initial.unit,
          target_value: String(initial.target_value),
          current_value: String(initial.current_value),
          period_start: initial.period_start.slice(0, 10),
          period_end: initial.period_end.slice(0, 10),
          status: initial.status,
          owner_id: initial.owner_id ?? "",
          project_id: initial.project_id ?? "",
          activity_id: initial.activity_id ?? "",
          notes: initial.notes ?? "",
        }
      : emptyForm,
  );
  const set = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({
          ...form,
          target_value: Number(form.target_value),
          current_value: Number(form.current_value),
          owner_id: form.owner_id || null,
          project_id: form.project_id || null,
          activity_id: form.activity_id || null,
          description: form.description || null,
          notes: form.notes || null,
        });
      }}
    >
      <div>
        <Label>Nome*</Label>
        <Input required value={form.name} onChange={(e) => set("name", e.target.value)} />
      </div>
      <div>
        <Label>Descrição</Label>
        <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <Label>Valor alvo*</Label>
          <Input
            required
            type="number"
            min="0.01"
            step="0.01"
            value={form.target_value}
            onChange={(e) => set("target_value", e.target.value)}
          />
        </div>
        <div>
          <Label>Valor atual</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={form.current_value}
            onChange={(e) => set("current_value", e.target.value)}
          />
        </div>
        <div>
          <Label>Unidade*</Label>
          <Input required value={form.unit} onChange={(e) => set("unit", e.target.value)} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label>Início*</Label>
          <Input
            required
            type="date"
            value={form.period_start}
            onChange={(e) => set("period_start", e.target.value)}
          />
        </div>
        <div>
          <Label>Fim*</Label>
          <Input
            required
            type="date"
            value={form.period_end}
            onChange={(e) => set("period_end", e.target.value)}
          />
        </div>
      </div>
      <div>
        <Label>Status</Label>
        <Select value={form.status} onValueChange={(value) => set("status", value)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {statuses.map((status) => (
              <SelectItem key={status.value} value={status.value}>
                {status.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <details className="rounded-md border px-3">
        <summary className="cursor-pointer py-3 text-sm font-medium">
          Vincular a projeto ou atividade
        </summary>
        <div className="grid gap-3 pb-3 sm:grid-cols-2">
          <div>
            <Label>Projeto</Label>
            <Select
              value={form.project_id || "none"}
              onValueChange={(value) => set("project_id", value === "none" ? "" : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Nenhum" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum</SelectItem>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Atividade</Label>
            <Select
              value={form.activity_id || "none"}
              onValueChange={(value) => set("activity_id", value === "none" ? "" : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Nenhuma" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhuma</SelectItem>
                {activities.map((activity) => (
                  <SelectItem key={activity.id} value={activity.id}>
                    {activity.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </details>
      <details className="rounded-md border px-3">
        <summary className="cursor-pointer py-3 text-sm font-medium">Observações</summary>
        <div className="pb-3">
          <Textarea
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            aria-label="Observações"
          />
        </div>
      </details>
      <div className="sticky bottom-0 z-10 flex justify-end gap-2 border-t bg-background/95 pt-3 pb-1 backdrop-blur">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" disabled={loading}>
          {loading ? "Salvando..." : "Salvar meta"}
        </Button>
      </div>
    </form>
  );
}
