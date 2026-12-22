import { GithubIssueActivityDialog } from "@/components/github-issue-activity-dialog";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useMemo, useEffect } from "react";
import {
  listActivities,
  listProjects,
  listRequesters,
  createActivity,
  updateActivity,
  deleteActivity,
  listActivityComments,
  listActivityHistory,
  addActivityComment,
  type Activity,
  type ActivityInput,
  type Project,
  type DirectoryUser,
  listUsers,
} from "@/integrations/api/domain";
import { listGoals, type Goal } from "@/integrations/api/goals";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/confirm-action";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Plus,
  Pencil,
  Trash2,
  KanbanSquare,
  ListIcon,
  GitBranch,
  Layers3,
  Target,
  RotateCcw,
} from "lucide-react";
import {
  ACTIVITY_STATUSES,
  PRIORITIES,
  IMPACTS,
  KANBAN_COLUMNS,
  PRIORITY_COLORS,
  labelOf,
} from "@/lib/constants";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/error-message";
import { listCatalog, type CatalogItem } from "@/integrations/api/catalogs";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/activities")({
  head: () => ({ meta: [{ title: "Atividades - Atlas" }] }),
  validateSearch: (search: Record<string, unknown>): { activity?: string } => ({
    activity: typeof search.activity === "string" ? search.activity : undefined,
  }),
  component: ActivitiesPage,
});

type ActivityFormValues = {
  name: string;
  description: string;
  category: string;
  activity_type: string;
  status: string;
  external_id: string;
  demand_code: string;
  start_at: string;
  due_at: string;
  completed_at: string;
  estimated_hours: string;
  spent_hours: string;
  priority: string;
  urgency: string;
  impact: string;
  project_id: string;
  requester_id: string;
  assignee_id: string;
  has_github: boolean;
  github_repo_url: string;
  github_collaborators: string;
  github_issue_number: string;
  github_issue_url: string;
  github_pr_number: string;
  github_pr_url: string;
  tags: string;
  shared_with: string[];
  notes: string;
};

function parseList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function ActivitiesPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { activity: activityId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [view, setView] = useState<"kanban" | "list" | "organize">("list");
  const [open, setOpen] = useState(false);
  const [datePreset, setDatePreset] = useState<"all" | "week" | "fortnight" | "month" | "custom">(
    "all",
  );
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [editing, setEditing] = useState<Activity | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("unfinished");
  const [filterPriority, setFilterPriority] = useState<string>("all");
  const [filterProject, setFilterProject] = useState<string>("all");
  const [filterRequester, setFilterRequester] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterActivityType, setFilterActivityType] = useState<string>("all");
  const [filterGithub, setFilterGithub] = useState<string>("all");
  const [filterTag, setFilterTag] = useState<string>("all");
  const [search, setSearch] = useState("");

  const { data: activities = [], isPending: activitiesLoading } = useQuery({
    queryKey: ["activities"],
    queryFn: () => listActivities(),
  });
  const openedActivity = activities.find((activity) => activity.id === activityId);
  const canEditOpenedActivity =
    openedActivity?.created_by === user?.id ||
    user?.roles?.includes("admin") ||
    user?.roles?.includes("gestor");
  const activeActivity = editing ?? (canEditOpenedActivity ? openedActivity : undefined);

  function closeActivityDialog() {
    setOpen(false);
    setEditing(null);
    if (activityId) void navigate({ search: {}, replace: true });
  }

  const { data: projects = [] } = useQuery({
    queryKey: ["projects-min"],
    queryFn: listProjects,
  });

  const { data: requesters = [] } = useQuery({
    queryKey: ["requesters-min"],
    queryFn: listRequesters,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["catalog", "categories"],
    queryFn: () => listCatalog("categories"),
  });

  const { data: activityTypes = [] } = useQuery({
    queryKey: ["catalog", "types"],
    queryFn: () => listCatalog("types"),
  });
  const { data: goals = [] } = useQuery({
    queryKey: ["goals"],
    queryFn: listGoals,
  });

  const { data: users = [] } = useQuery({
    queryKey: ["directory-users"],
    queryFn: () => listUsers(),
  });

  const periodRange = useMemo(() => {
    if (datePreset === "custom") return { from: customFrom, to: customTo };
    if (datePreset === "all") return { from: "", to: "" };
    const end = new Date();
    const start = new Date(end);
    if (datePreset === "week") start.setDate(start.getDate() - 6);
    if (datePreset === "fortnight") start.setDate(start.getDate() - 14);
    if (datePreset === "month") start.setDate(start.getDate() - 29);
    const iso = (date: Date) => date.toISOString().slice(0, 10);
    return { from: iso(start), to: iso(end) };
  }, [datePreset, customFrom, customTo]);

  const filtered = useMemo(
    () =>
      activities.filter((a) => {
        if (
          filterStatus === "unfinished"
            ? a.status === "concluida"
            : filterStatus !== "all" && a.status !== filterStatus
        )
          return false;
        if (filterPriority !== "all" && a.priority !== filterPriority) return false;
        if (filterProject !== "all" && a.project_id !== filterProject) return false;
        if (filterRequester !== "all" && a.requester_id !== filterRequester) return false;
        if (filterCategory !== "all" && a.category !== filterCategory) return false;
        if (filterActivityType !== "all" && a.activity_type !== filterActivityType) return false;
        if (filterGithub === "yes" && !a.has_github) return false;
        if (filterGithub === "no" && a.has_github) return false;
        if (filterTag !== "all" && !a.tags?.includes(filterTag)) return false;
        if (
          search &&
          ![a.name, a.description, a.external_id, a.demand_code, ...(a.tags ?? [])]
            .filter(Boolean)
            .some((value) => value!.toLowerCase().includes(search.toLowerCase()))
        )
          return false;
        if (periodRange.from || periodRange.to) {
          const activityStart = new Date(a.start_at ?? a.due_at ?? 0).getTime();
          const activityEnd = new Date(a.due_at ?? a.start_at ?? 0).getTime();
          const from = periodRange.from
            ? new Date(periodRange.from + "T00:00:00").getTime()
            : Number.NEGATIVE_INFINITY;
          const to = periodRange.to
            ? new Date(periodRange.to + "T23:59:59").getTime()
            : Number.POSITIVE_INFINITY;
          if (activityStart > to || activityEnd < from) return false;
        }
        return true;
      }),
    [
      activities,
      filterStatus,
      filterPriority,
      filterProject,
      filterRequester,
      filterCategory,
      filterActivityType,
      filterGithub,
      filterTag,
      search,
      periodRange,
    ],
  );

  const clearFilters = () => {
    setFilterStatus("unfinished");
    setFilterPriority("all");
    setFilterProject("all");
    setFilterRequester("all");
    setFilterCategory("all");
    setFilterActivityType("all");
    setFilterGithub("all");
    setFilterTag("all");
    setSearch("");
    setDatePreset("all");
    setCustomFrom("");
    setCustomTo("");
  };

  const listItems = [...filtered].sort((left, right) => {
    const leftClosed = left.status === "concluida" || left.status === "cancelada";
    const rightClosed = right.status === "concluida" || right.status === "cancelada";
    if (leftClosed !== rightClosed) return leftClosed ? 1 : -1;
    const leftDue = left.due_at ? new Date(left.due_at).getTime() : Number.POSITIVE_INFINITY;
    const rightDue = right.due_at ? new Date(right.due_at).getTime() : Number.POSITIVE_INFINITY;
    if (leftDue !== rightDue) return leftDue - rightDue;
    return (
      PRIORITIES.findIndex((priority) => priority.value === right.priority) -
      PRIORITIES.findIndex((priority) => priority.value === left.priority)
    );
  });

  const upsert = useMutation({
    mutationFn: async (payload: ActivityInput) => {
      const normalizedPayload = { ...payload };
      if (normalizedPayload.status === "concluida" && !normalizedPayload.completed_at) {
        normalizedPayload.completed_at = new Date().toISOString();
      }
      if (activeActivity) {
        await updateActivity(activeActivity.id, normalizedPayload);
      } else {
        await createActivity(normalizedPayload);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["activities"] });
      qc.invalidateQueries({ queryKey: ["activity-history"] });
      qc.invalidateQueries({ queryKey: ["activity-comments"] });
      closeActivityDialog();
      toast.success(activeActivity ? "Atividade atualizada" : "Atividade criada");
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  const [change, setChange] = useState<{ id: string; status: string } | null>(null);
  const [reason, setReason] = useState("");
  const currentActivity = activities.find((a) => a.id === change?.id);
  function requestChange(id: string, status: string) {
    if (activities.find((a) => a.id === id)?.status === status) return;
    setReason("");
    setChange({ id, status });
  }
  const [importOpen, setImportOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [issue, setIssue] = useState<{ repository: string; number: number; url: string } | null>(
    null,
  );
  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const current = activities.find((item) => item.id === id);
      if (!current) return;
      await updateActivity(id, {
        ...current,
        status_reason: reason.trim(),
        status,
        has_github: current.has_github ?? false,
        github_collaborators: current.github_collaborators ?? [],
        tags: current.tags ?? [],
        shared_with: current.shared_with ?? [],
        completed_at:
          status === "concluida"
            ? current.completed_at || new Date().toISOString()
            : current.completed_at,
      });
    },
    onSuccess: () => {
      setChange(null);
      qc.invalidateQueries({ queryKey: ["activities"] });
      qc.invalidateQueries({ queryKey: ["activity-comments"] });
      qc.invalidateQueries({ queryKey: ["activity-history"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      await deleteActivity(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["activities"] });
      qc.invalidateQueries({ queryKey: ["github-items"] });
      toast.success("Removida");
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  function onDrop(e: React.DragEvent, status: string) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    if (id) requestChange(id, status);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Atividades</h1>
          <p className="text-sm text-muted-foreground">
            Veja o que precisa ser feito e atualize o andamento.
          </p>
        </div>
        <Button variant="outline" className="ml-auto" onClick={() => setImportOpen(true)}>
          <GitBranch className="mr-2 h-4 w-4" />
          Clonar issue
        </Button>
        <Dialog open={importOpen} onOpenChange={setImportOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Clonar issue do GitHub</DialogTitle>
              <DialogDescription>
                Use o link de uma issue que sua conta pode acessar. Você pode acompanhar o trabalho
                sem assumir a issue no GitHub.
              </DialogDescription>
            </DialogHeader>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const match =
                  /^https:\/\/github\.com\/([a-z0-9-]+\/[a-z0-9_.-]+)\/issues\/([1-9]\d*)\/?(?:[?#].*)?$/i.exec(
                    url.trim(),
                  );
                if (!match || !Number.isSafeInteger(Number(match[2])))
                  return toast.error("Informe o link de uma issue do GitHub.");
                setIssue({
                  repository: match[1],
                  number: Number(match[2]),
                  url: "https://github.com/" + match[1] + "/issues/" + match[2],
                });
                setImportOpen(false);
              }}
            >
              <Label htmlFor="issue-link">Link da issue</Label>
              <Input
                id="issue-link"
                type="url"
                required
                placeholder="https://github.com/org/repo/issues/123"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              <DialogFooter>
                <Button>Revisar atividade</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        {issue && (
          <GithubIssueActivityDialog
            issue={issue}
            mode="create"
            onClose={() => setIssue(null)}
            onLinked={(id) => {
              setIssue(null);
              setUrl("");
              void navigate({ search: { activity: id } });
            }}
          />
        )}
        {change && currentActivity && (
          <Dialog
            open
            onOpenChange={(v) => {
              if (!v && !updateStatus.isPending) setChange(null);
            }}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Alterar status</DialogTitle>
                <DialogDescription>{currentActivity.name}</DialogDescription>
              </DialogHeader>
              <ReasonField
                from={currentActivity.status}
                to={change.status}
                value={reason}
                onChange={setReason}
              />
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" disabled={updateStatus.isPending}>
                    Cancelar
                  </Button>
                </DialogClose>
                <Button
                  disabled={reason.trim().length < 10 || updateStatus.isPending}
                  onClick={() => updateStatus.mutate(change)}
                >
                  Confirmar alteração
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
        <Dialog
          open={open || Boolean(activityId)}
          onOpenChange={(v) => {
            if (v) setOpen(true);
            else closeActivityDialog();
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-1.5 h-4 w-4" />
              Nova atividade
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {activeActivity
                  ? "Editar atividade"
                  : activityId
                    ? (openedActivity?.name ?? "Atividade")
                    : "Nova atividade"}
              </DialogTitle>
              <DialogDescription>
                {activeActivity
                  ? "Atualize os dados e o andamento da atividade."
                  : activityId
                    ? openedActivity
                      ? labelOf(ACTIVITY_STATUSES, openedActivity.status)
                      : activitiesLoading
                        ? "Carregando atividade…"
                        : "Atividade indisponível."
                    : "Comece pelo nome. Os demais campos podem ser preenchidos depois."}
              </DialogDescription>
            </DialogHeader>
            {activeActivity ? (
              <ActivityForm
                key={activeActivity.id}
                initial={activeActivity}
                projects={projects}
                requesters={requesters}
                categories={categories}
                activityTypes={activityTypes}
                users={users}
                onSubmit={(v) => upsert.mutate(v)}
                loading={upsert.isPending}
              />
            ) : activityId ? (
              openedActivity?.description && (
                <p className="whitespace-pre-wrap text-sm">{openedActivity.description}</p>
              )
            ) : (
              <ActivityQuickForm
                projects={projects}
                onSubmit={(value) => upsert.mutate(value)}
                loading={upsert.isPending}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Tabs
          value={view}
          onValueChange={(v) =>
            setView(v === "kanban" || v === "list" || v === "organize" ? v : "kanban")
          }
        >
          <TabsList>
            <TabsTrigger value="list">
              <ListIcon className="mr-1.5 h-3.5 w-3.5" />
              Lista
            </TabsTrigger>
            <TabsTrigger value="kanban">
              <KanbanSquare className="mr-1.5 h-3.5 w-3.5" />
              Quadro
            </TabsTrigger>
            <TabsTrigger value="organize">
              <Layers3 className="mr-1.5 h-3.5 w-3.5" />
              Por vínculo
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <Input
          placeholder="Buscar atividade..."
          aria-label="Buscar atividades"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 w-full sm:w-56"
        />
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="h-9 w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="unfinished">Sem concluídas</SelectItem>
            <SelectItem value="all">Todos os status</SelectItem>
            {ACTIVITY_STATUSES.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="h-9 w-40">
            <SelectValue placeholder="Prioridade" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas prioridades</SelectItem>
            {PRIORITIES.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <details className="group relative">
          <summary className="flex h-9 cursor-pointer list-none items-center rounded-md border border-input bg-background px-3 text-sm hover:bg-accent">
            Mais filtros <span className="ml-1 text-muted-foreground">⌄</span>
          </summary>
          <div className="absolute left-0 z-20 mt-2 grid min-w-[min(90vw,42rem)] grid-cols-1 gap-2 rounded-lg border bg-popover p-3 shadow-lg sm:grid-cols-2 lg:grid-cols-3">
            <Select value={filterProject} onValueChange={setFilterProject}>
              <SelectTrigger className="h-9 w-44">
                <SelectValue placeholder="Projeto" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os projetos</SelectItem>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterRequester} onValueChange={setFilterRequester}>
              <SelectTrigger className="h-9 w-44">
                <SelectValue placeholder="Solicitante" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os solicitantes</SelectItem>
                {requesters.map((requester) => (
                  <SelectItem key={requester.id} value={requester.id}>
                    {requester.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="h-9 w-40">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas categorias</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.name}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterActivityType} onValueChange={setFilterActivityType}>
              <SelectTrigger className="h-9 w-40">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                {activityTypes.map((type) => (
                  <SelectItem key={type.id} value={type.name}>
                    {type.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterGithub} onValueChange={setFilterGithub}>
              <SelectTrigger className="h-9 w-36">
                <SelectValue placeholder="GitHub" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Com ou sem GitHub</SelectItem>
                <SelectItem value="yes">Com GitHub</SelectItem>
                <SelectItem value="no">Sem GitHub</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={datePreset}
              onValueChange={(value) => setDatePreset(value as typeof datePreset)}
            >
              <SelectTrigger className="h-9 w-44">
                <SelectValue placeholder="Período" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os períodos</SelectItem>
                <SelectItem value="week">Últimos 7 dias</SelectItem>
                <SelectItem value="fortnight">Últimos 15 dias</SelectItem>
                <SelectItem value="month">Últimos 30 dias</SelectItem>
                <SelectItem value="custom">Personalizado / sprint</SelectItem>
              </SelectContent>
            </Select>
            {datePreset === "custom" && (
              <>
                <Input
                  type="date"
                  className="h-9 w-36"
                  value={customFrom}
                  onChange={(event) => setCustomFrom(event.target.value)}
                />
                <Input
                  type="date"
                  className="h-9 w-36"
                  value={customTo}
                  onChange={(event) => setCustomTo(event.target.value)}
                />
              </>
            )}
            <Button variant="outline" size="sm" className="h-9" onClick={clearFilters}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Limpar filtros
            </Button>
          </div>
        </details>
      </div>
      <div className="text-xs text-muted-foreground">
        Exibindo {filtered.length} de {activities.length} atividades
      </div>
      {filtered.length === 0 && (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="font-medium">
            {activities.length === 0
              ? "Você ainda não tem atividades"
              : "Nenhuma atividade encontrada"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {activities.length === 0
              ? "Crie uma atividade para começar a organizar o trabalho."
              : "Ajuste os filtros ou limpe a busca para ver suas atividades."}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              if (activities.length === 0) {
                setEditing(null);
                setOpen(true);
              } else clearFilters();
            }}
          >
            {activities.length === 0 ? (
              <Plus className="mr-1.5 h-3.5 w-3.5" />
            ) : (
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            )}
            {activities.length === 0 ? "Criar atividade" : "Limpar filtros"}
          </Button>
        </div>
      )}

      {filtered.length === 0 ? null : view === "organize" ? (
        <OrganizedActivities activities={filtered} projects={projects} goals={goals} />
      ) : view === "kanban" ? (
        <div className="grid gap-3 grid-flow-col auto-cols-[minmax(260px,1fr)] overflow-x-auto pb-2">
          {KANBAN_COLUMNS.filter((col) => filterStatus !== "unfinished" || col !== "concluida").map(
            (col) => {
              const items = filtered.filter((a) => a.status === col);
              return (
                <div
                  key={col}
                  className="rounded-lg border border-border bg-card/50 min-h-[200px]"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => onDrop(e, col)}
                >
                  <div className="flex items-center justify-between px-3 py-2 border-b border-border">
                    <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {labelOf(ACTIVITY_STATUSES, col)}
                    </div>
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      {items.length}
                    </span>
                  </div>
                  <div className="p-2 space-y-2">
                    {items.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData("text/plain", a.id)}
                        onClick={() => {
                          setEditing(a);
                          setOpen(true);
                        }}
                        aria-label={`Editar atividade: ${a.name}`}
                        className="block w-full cursor-grab rounded-md border border-border bg-card p-2.5 text-left hover:border-primary/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
                      >
                        <div className="text-sm font-medium leading-snug">{a.name}</div>
                        {a.category && (
                          <div className="mt-1 text-[10px] text-muted-foreground">{a.category}</div>
                        )}
                        {(a.github_repo_url || a.github_collaborators?.length) && (
                          <div className="mt-1 space-y-0.5 text-[10px] text-muted-foreground">
                            {a.github_repo_url && (
                              <div className="truncate">GitHub: {a.github_repo_url}</div>
                            )}
                            {a.github_collaborators?.length ? (
                              <div>Colaboradores: {a.github_collaborators.join(", ")}</div>
                            ) : null}
                          </div>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-1">
                          <Badge className={`text-[10px] ${PRIORITY_COLORS[a.priority]} border-0`}>
                            {labelOf(PRIORITIES, a.priority)}
                          </Badge>
                          {a.has_github && <GitBranch className="h-3 w-3 text-muted-foreground" />}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            },
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {listItems.map((a) => (
            <div
              key={a.id}
              className="flex flex-col gap-3 rounded-lg border bg-card p-3 sm:flex-row sm:items-center sm:px-4"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{a.name}</div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {a.category && <span>{a.category}</span>}
                  {a.project_id && (
                    <span>{projects.find((project) => project.id === a.project_id)?.name}</span>
                  )}
                  {a.due_at && <span>Prazo {new Date(a.due_at).toLocaleDateString()}</span>}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <Select
                  value={a.status}
                  onValueChange={(status) => requestChange(a.id, status)}
                  disabled={updateStatus.isPending}
                >
                  <SelectTrigger
                    className="h-8 w-40 bg-background px-2"
                    aria-label={`Alterar status de ${a.name}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTIVITY_STATUSES.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Badge className={`${PRIORITY_COLORS[a.priority]} border-0 text-[10px]`}>
                  {labelOf(PRIORITIES, a.priority)}
                </Badge>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  aria-label={`Editar atividade ${a.name}`}
                  onClick={() => {
                    setEditing(a);
                    setOpen(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <ConfirmAction
                  title={`Excluir “${a.name}”?`}
                  description="A atividade será removida permanentemente. Essa ação não pode ser desfeita."
                  onConfirm={() => del.mutate(a.id)}
                  trigger={
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive"
                      aria-label={`Excluir atividade ${a.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  }
                />
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="rounded-lg border border-dashed px-4 py-12 text-center text-sm text-muted-foreground">
              Nenhuma atividade encontrada.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function OrganizedActivities({
  activities,
  projects,
  goals,
}: {
  activities: Activity[];
  projects: Project[];
  goals: Goal[];
}) {
  const projectGroups = projects
    .map((project) => ({
      project,
      activities: activities.filter((activity) => activity.project_id === project.id),
    }))
    .filter((group) => group.activities.length > 0);
  const linkedGoalIds = new Set(
    goals.filter((goal) => goal.activity_id).map((goal) => goal.activity_id),
  );
  const goalGroups = goals
    .map((goal) => ({
      goal,
      activity: activities.find((activity) => activity.id === goal.activity_id),
    }))
    .filter((group) => group.activity);
  const unlinked = activities.filter(
    (activity) => !activity.project_id && !linkedGoalIds.has(activity.id),
  );

  return (
    <div className="space-y-4">
      <ContextGroup title="Por projetos" icon={<Layers3 className="h-4 w-4" />}>
        {projectGroups.map(({ project, activities: items }) => (
          <ContextSection
            key={project.id}
            title={project.name}
            count={items.length}
            activities={items}
          />
        ))}
        {projectGroups.length === 0 && (
          <EmptyContext text="Nenhuma atividade vinculada a projeto." />
        )}
      </ContextGroup>
      <ContextGroup title="Por metas" icon={<Target className="h-4 w-4" />}>
        {goalGroups.map(({ goal, activity }) => (
          <ContextSection
            key={goal.id}
            title={goal.name}
            count={1}
            activities={activity ? [activity] : []}
            subtitle="Meta vinculada"
          />
        ))}
        {goalGroups.length === 0 && <EmptyContext text="Nenhuma atividade vinculada a meta." />}
      </ContextGroup>
      <ContextGroup title="Sem vínculo" icon={<ListIcon className="h-4 w-4" />}>
        <ContextSection
          title="Atividades independentes"
          count={unlinked.length}
          activities={unlinked}
        />
      </ContextGroup>
    </div>
  );
}

function ContextGroup({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-3">
        <div className="text-primary">{icon}</div>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">{children}</CardContent>
    </Card>
  );
}

function ContextSection({
  title,
  count,
  activities,
  subtitle,
}: {
  title: string;
  count: number;
  activities: Activity[];
  subtitle?: string;
}) {
  return (
    <div className="rounded-lg border border-border/70 bg-muted/10 p-3">
      <div className="mb-2 flex items-center justify-between">
        <div>
          <div className="font-medium">{title}</div>
          {subtitle && <div className="text-xs text-muted-foreground">{subtitle}</div>}
        </div>
        <Badge variant="outline" className="text-[10px]">
          {count}
        </Badge>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        {activities.map((activity) => (
          <div key={activity.id} className="rounded-md border border-border bg-card p-2.5">
            <div className="text-sm font-medium">{activity.name}</div>
            <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-muted-foreground">
              <span>{labelOf(ACTIVITY_STATUSES, activity.status)}</span>
              {activity.category && <span>{activity.category}</span>}
              {activity.due_at && (
                <span>Prazo: {new Date(activity.due_at).toLocaleDateString()}</span>
              )}
            </div>
          </div>
        ))}
      </div>
      {activities.length === 0 && (
        <div className="text-xs text-muted-foreground">Nenhuma atividade neste contexto.</div>
      )}
    </div>
  );
}

function EmptyContext({ text }: { text: string }) {
  return (
    <div className="rounded-md border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
      {text}
    </div>
  );
}

function toDatetimeLocalValue(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  const local = new Date(date.getTime() - offsetMs);
  return local.toISOString().slice(0, 16);
}

function ActivityQuickForm({
  projects,
  onSubmit,
  loading,
}: {
  projects: Project[];
  onSubmit: (value: ActivityInput) => void;
  loading: boolean;
}) {
  const [name, setName] = useState("");
  const [projectId, setProjectId] = useState("none");

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const trimmedName = name.trim();
        if (!trimmedName) return;
        onSubmit({ name: trimmedName, project_id: projectId === "none" ? null : projectId });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="quick-activity-name">O que precisa ser feito?</Label>
        <Input
          id="quick-activity-name"
          autoFocus
          required
          maxLength={255}
          placeholder="Ex.: Revisar o orçamento do projeto"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      {projects.length > 0 && (
        <div className="space-y-2">
          <Label htmlFor="quick-activity-project">Projeto (opcional)</Label>
          <Select value={projectId} onValueChange={setProjectId}>
            <SelectTrigger id="quick-activity-project">
              <SelectValue placeholder="Sem projeto" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sem projeto</SelectItem>
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id}>
                  {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        A atividade será criada como “A fazer”. Você pode completar os detalhes depois.
      </p>
      <DialogFooter className="sticky bottom-0 z-10 border-t bg-background/95 pt-3 pb-1 backdrop-blur">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" disabled={loading || !name.trim()}>
          {loading ? "Criando..." : "Criar atividade"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ActivityForm({
  initial,
  projects,
  requesters,
  categories,
  activityTypes,
  users,
  onSubmit,
  loading,
}: {
  initial?: Activity;
  projects: Project[];
  requesters: { id: string; name: string }[];
  categories: CatalogItem[];
  activityTypes: CatalogItem[];
  users: DirectoryUser[];
  onSubmit: (v: ActivityInput) => void;
  loading: boolean;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    category: initial?.category ?? "",
    activity_type: initial?.activity_type ?? "",
    status: initial?.status ?? "backlog",
    external_id: initial?.external_id ?? "",
    demand_code: initial?.demand_code ?? "",
    start_at: toDatetimeLocalValue(initial?.start_at),
    due_at: toDatetimeLocalValue(initial?.due_at),
    completed_at: toDatetimeLocalValue(initial?.completed_at),
    estimated_hours: initial?.estimated_hours ?? "",
    spent_hours: initial?.spent_hours ?? "",
    priority: initial?.priority ?? "media",
    urgency: initial?.urgency ?? "media",
    impact: initial?.impact ?? "medio",
    project_id: initial?.project_id ?? "",
    requester_id: initial?.requester_id ?? "",
    assignee_id: initial?.assignee_id ?? "",
    has_github: Boolean(initial?.has_github),
    github_repo_url: initial?.github_repo_url ?? "",
    github_collaborators: initial?.github_collaborators?.join(", ") ?? "",
    github_issue_number: initial?.github_issue_number ?? "",
    github_issue_url: initial?.github_issue_url ?? "",
    github_pr_number: initial?.github_pr_number ?? "",
    github_pr_url: initial?.github_pr_url ?? "",
    tags: initial?.tags?.join(", ") ?? "",
    shared_with: initial?.shared_with ?? [],
    notes: initial?.notes ?? "",
  });

  const [statusReason, setStatusReason] = useState("");
  const needsReason = initial && initial.status !== form.status;
  const [comment, setComment] = useState("");

  const commentsQuery = useQuery({
    queryKey: ["activity-comments", initial?.id],
    queryFn: () => listActivityComments(initial!.id),
    enabled: Boolean(initial?.id),
  });

  const historyQuery = useQuery({
    queryKey: ["activity-history", initial?.id],
    queryFn: () => listActivityHistory(initial!.id),
    enabled: Boolean(initial?.id),
  });

  const addCommentMutation = useMutation({
    mutationFn: async () => {
      if (!initial?.id) return;
      const content = comment.trim();
      if (!content) return;
      await addActivityComment(initial.id, content);
    },
    onSuccess: () => {
      setComment("");
      if (initial?.id) {
        qc.invalidateQueries({ queryKey: ["activity-comments", initial.id] });
        qc.invalidateQueries({ queryKey: ["activity-history", initial.id] });
      }
      toast.success("Comentário registrado");
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  useEffect(() => {
    const project = projects.find((item) => item.id === form.project_id);
    if (!project) return;
    if (!project.has_github && !project.github_repo_url && !project.github_collaborators?.length) {
      return;
    }

    setForm((current) => {
      if (current.project_id !== project.id) return current;
      let changed = false;
      const next = { ...current };

      if (
        !next.has_github &&
        (project.has_github || project.github_repo_url || project.github_collaborators?.length)
      ) {
        next.has_github = true;
        changed = true;
      }
      if (!next.github_repo_url && project.github_repo_url) {
        next.github_repo_url = project.github_repo_url;
        changed = true;
      }
      if (!next.github_collaborators && project.github_collaborators?.length) {
        next.github_collaborators = project.github_collaborators.join(", ");
        changed = true;
      }

      return changed ? next : current;
    });
  }, [form.project_id, projects]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (needsReason && statusReason.trim().length < 10)
          return toast.error("Explique a mudança em pelo menos 10 caracteres.");
        onSubmit({
          ...form,
          status_reason: needsReason ? statusReason.trim() : undefined,
          project_id: form.project_id || null,
          requester_id: form.requester_id || null,
          assignee_id: form.assignee_id || null,
          tags: form.tags ? parseList(form.tags) : [],
          shared_with: form.shared_with,
          start_at: form.start_at ? new Date(form.start_at).toISOString() : null,
          due_at: form.due_at ? new Date(form.due_at).toISOString() : null,
          completed_at: form.completed_at ? new Date(form.completed_at).toISOString() : null,
          estimated_hours: form.estimated_hours === "" ? null : Number(form.estimated_hours),
          spent_hours: form.spent_hours === "" ? null : Number(form.spent_hours),
          has_github: Boolean(form.has_github),
          github_repo_url: form.has_github ? form.github_repo_url || null : null,
          github_collaborators: form.has_github ? parseList(form.github_collaborators) : [],
        });
      }}
      className="space-y-3"
    >
      <div>
        <Label>Nome*</Label>
        <Input
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
      </div>
      <div>
        <Label>Descrição</Label>
        <Textarea
          rows={2}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <Label>Categoria</Label>
          <Select
            value={form.category || "none"}
            onValueChange={(value) => setForm({ ...form, category: value === "none" ? "" : value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="—" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">— Nenhuma —</SelectItem>
              {categories.map((item) => (
                <SelectItem key={item.id} value={item.name}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Tipo</Label>
          <Select
            value={form.activity_type || "none"}
            onValueChange={(value) =>
              setForm({ ...form, activity_type: value === "none" ? "" : value })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="—" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">— Nenhum —</SelectItem>
              {activityTypes.map((item) => (
                <SelectItem key={item.id} value={item.name}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Status</Label>
          <Select
            value={form.status}
            onValueChange={(v) => {
              setStatusReason("");
              setForm({ ...form, status: v });
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ACTIVITY_STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {needsReason && (
            <ReasonField
              from={initial.status}
              to={form.status}
              value={statusReason}
              onChange={setStatusReason}
            />
          )}
        </div>
      </div>

      <div>
        <Label>Projeto</Label>
        <Select
          value={form.project_id || "none"}
          onValueChange={(v) => setForm({ ...form, project_id: v === "none" ? "" : v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecione um projeto" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Sem projeto</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <details className="rounded-md border px-3">
        <summary className="cursor-pointer py-3 text-sm font-medium">Mais opções</summary>
        <div className="grid grid-cols-1 gap-3 pb-3 sm:grid-cols-2">
          <div>
            <Label>ID externo</Label>
            <Input
              value={form.external_id}
              onChange={(e) => setForm({ ...form, external_id: e.target.value })}
            />
          </div>
          <div>
            <Label>Código da demanda</Label>
            <Input
              value={form.demand_code}
              onChange={(e) => setForm({ ...form, demand_code: e.target.value })}
            />
          </div>
          <div>
            <Label>Início</Label>
            <Input
              type="datetime-local"
              value={form.start_at}
              onChange={(e) => setForm({ ...form, start_at: e.target.value })}
            />
          </div>
        </div>
      </details>

      <div>
        <Label>Prazo</Label>
        <Input
          type="datetime-local"
          value={form.due_at}
          onChange={(e) => setForm({ ...form, due_at: e.target.value })}
        />
      </div>

      <details className="rounded-md border px-3">
        <summary className="cursor-pointer py-3 text-sm font-medium">Estimativa de esforço</summary>
        <div className="grid grid-cols-1 gap-3 pb-3 sm:grid-cols-2">
          <div>
            <Label>Horas estimadas</Label>
            <Input
              type="number"
              step="0.5"
              value={form.estimated_hours}
              onChange={(e) => setForm({ ...form, estimated_hours: e.target.value })}
            />
          </div>
          <div>
            <Label>Horas gastas</Label>
            <Input
              type="number"
              step="0.5"
              value={form.spent_hours}
              onChange={(e) => setForm({ ...form, spent_hours: e.target.value })}
            />
          </div>
        </div>
      </details>

      <div>
        <div>
          <Label>Prioridade</Label>
          <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORITIES.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <details className="rounded-md border px-3">
        <summary className="cursor-pointer py-3 text-sm font-medium">Urgência e impacto</summary>
        <div className="grid grid-cols-1 gap-3 pb-3 sm:grid-cols-2">
          <div>
            <Label>Urgência</Label>
            <Select value={form.urgency} onValueChange={(v) => setForm({ ...form, urgency: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Impacto</Label>
            <Select value={form.impact} onValueChange={(v) => setForm({ ...form, impact: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {IMPACTS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </details>

      <div>
        <Label>Solicitante</Label>
        <Select
          value={form.requester_id || "none"}
          onValueChange={(v) => setForm({ ...form, requester_id: v === "none" ? "" : v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecione um solicitante" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Sem solicitante</SelectItem>
            {requesters.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <details className="rounded-md border px-3">
        <summary className="cursor-pointer py-3 text-sm font-medium">
          Integrações e organização
        </summary>
        <div className="space-y-3 pb-3">
          <div className="space-y-2 rounded-lg border border-border p-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.has_github}
                disabled={Boolean(initial?.github_issue_id)}
                onChange={(e) => setForm({ ...form, has_github: e.target.checked })}
              />
              <GitBranch className="h-3.5 w-3.5" /> Possui repositório GitHub
            </label>
            {form.has_github && (
              <div className="space-y-2 pt-2">
                <Input
                  placeholder="URL do repositório"
                  value={form.github_repo_url}
                  onChange={(e) => setForm({ ...form, github_repo_url: e.target.value })}
                />
                <Input
                  placeholder="Colaboradores do projeto, separados por vírgula"
                  value={form.github_collaborators}
                  onChange={(e) => setForm({ ...form, github_collaborators: e.target.value })}
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="Nº Issue"
                    value={form.github_issue_number}
                    readOnly={Boolean(initial?.github_issue_id)}
                    onChange={(e) => setForm({ ...form, github_issue_number: e.target.value })}
                  />
                  <Input
                    placeholder="URL Issue"
                    value={form.github_issue_url}
                    readOnly={Boolean(initial?.github_issue_id)}
                    onChange={(e) => setForm({ ...form, github_issue_url: e.target.value })}
                  />
                  <Input
                    placeholder="Nº PR"
                    value={form.github_pr_number}
                    onChange={(e) => setForm({ ...form, github_pr_number: e.target.value })}
                  />
                  <Input
                    placeholder="URL PR"
                    value={form.github_pr_url}
                    onChange={(e) => setForm({ ...form, github_pr_url: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <Label>Tags</Label>
            <Input
              placeholder="tag1, tag2"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
            />
          </div>
          <div>
            <Label>Compartilhar com</Label>
            <ActivityUserSharePicker
              users={users}
              selected={form.shared_with}
              onChange={(shared_with) => setForm({ ...form, shared_with })}
            />
          </div>
          <div>
            <Label>Observações</Label>
            <Textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
        </div>
      </details>

      {initial?.id && (
        <details className="rounded-md border px-3">
          <summary className="cursor-pointer py-3 text-sm font-medium">
            Comentários e histórico
          </summary>
          <div className="space-y-4 pb-3">
            <div>
              <h3 className="font-medium">Comentários operacionais</h3>
              <p className="text-xs text-muted-foreground">
                Registre contexto, bloqueios e próximos passos sem sair da atividade.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="activity-comment">Novo comentário</Label>
              <Textarea
                id="activity-comment"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Ex.: aguardando validação do time X"
              />
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => addCommentMutation.mutate()}
                  disabled={!comment.trim() || addCommentMutation.isPending}
                >
                  {addCommentMutation.isPending ? "Salvando..." : "Adicionar comentário"}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-medium">Comentários recentes</h4>
              <div className="space-y-2">
                {(commentsQuery.data?.data ?? []).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-md border border-border bg-background p-3 text-sm"
                  >
                    <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                      <span>{item.author_name ?? item.author_email ?? "Sistema"}</span>
                      <span>{new Date(item.created_at).toLocaleString()}</span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm">{item.content}</p>
                  </div>
                ))}
                {(commentsQuery.data?.data ?? []).length === 0 && (
                  <div className="rounded-md border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
                    Nenhum comentário ainda.
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-medium">Histórico operacional</h4>
              <div className="space-y-2">
                {(historyQuery.data?.data ?? []).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-md border border-border bg-background p-3 text-sm"
                  >
                    <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                      <span>{item.summary}</span>
                      <span>{new Date(item.created_at).toLocaleString()}</span>
                    </div>
                    <p className="mt-2 text-sm">{item.details ? item.details : item.event_type}</p>
                  </div>
                ))}
                {(historyQuery.data?.data ?? []).length === 0 && (
                  <div className="rounded-md border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
                    Nenhuma mudança registrada ainda.
                  </div>
                )}
              </div>
            </div>
          </div>
        </details>
      )}

      <DialogFooter className="sticky bottom-0 z-10 border-t bg-background/95 pt-3 backdrop-blur">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" disabled={loading}>
          {initial ? "Salvar" : "Criar atividade"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ActivityUserSharePicker({
  users,
  selected,
  onChange,
}: {
  users: DirectoryUser[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  return (
    <div className="mt-1 max-h-32 space-y-1 overflow-y-auto rounded-md border border-border p-2">
      {users.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nenhum outro usuário cadastrado.</p>
      ) : (
        users.map((item) => {
          const checked = selected.includes(item.id);
          return (
            <label
              key={item.id}
              className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-xs hover:bg-muted/50"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() =>
                  onChange(
                    checked ? selected.filter((id) => id !== item.id) : [...selected, item.id],
                  )
                }
              />
              <span className="min-w-0 truncate">{item.full_name || item.email}</span>
              <span className="ml-auto truncate text-[10px] text-muted-foreground">
                {item.email}
              </span>
            </label>
          );
        })
      )}
    </div>
  );
}

function ReasonField({
  from,
  to,
  value,
  onChange,
}: {
  from: string;
  to: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor="status-reason">
        Motivo obrigatório · {labelOf(ACTIVITY_STATUSES, from)} → {labelOf(ACTIVITY_STATUSES, to)}
      </Label>
      <Textarea
        id="status-reason"
        required
        minLength={10}
        maxLength={1000}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="O que mudou para justificar este novo status?"
      />
      <p className="text-xs text-muted-foreground">
        Mínimo de 10 caracteres. O motivo ficará nos comentários.
      </p>
    </div>
  );
}
