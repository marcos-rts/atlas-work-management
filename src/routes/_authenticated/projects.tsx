import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  listProjects,
  createProject,
  updateProject,
  deleteProject,
  listUsers,
  type Project,
  type ProjectInput,
  type DirectoryUser,
} from "@/integrations/api/domain";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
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
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Filter,
  Users,
  Tag,
  FolderKanban,
  CalendarDays,
} from "lucide-react";
import { PROJECT_STATUSES, labelOf } from "@/lib/constants";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/error-message";

export const Route = createFileRoute("/_authenticated/projects")({
  head: () => ({ meta: [{ title: "Projetos - Atlas" }] }),
  component: ProjectsPage,
});

type ProjectFormValues = {
  name: string;
  description: string;
  project_type: string;
  parent_id: string;
  owner_id: string;
  status: string;
  start_date: string;
  end_date_planned: string;
  end_date_actual: string;
  has_github: boolean;
  github_repo_url: string;
  github_collaborators: string;
  notes: string;
  tags: string;
  shared_with: string[];
};

function toDateInputValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "";
  return String(value).slice(0, 10);
}

function parseList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function createProjectFormValues(initial?: Project, ownerId: string | null = null) {
  return {
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    project_type: initial?.project_type ?? "",
    parent_id: initial?.parent_id ?? "",
    owner_id: initial?.owner_id ?? ownerId ?? "",
    status: initial?.status ?? "planejado",
    start_date: toDateInputValue(initial?.start_date),
    end_date_planned: toDateInputValue(initial?.end_date_planned),
    end_date_actual: toDateInputValue(initial?.end_date_actual),
    has_github: initial?.has_github ?? false,
    github_repo_url: initial?.github_repo_url ?? "",
    github_collaborators: initial?.github_collaborators?.join(", ") ?? "",
    notes: initial?.notes ?? "",
    tags: initial?.tags?.join(", ") ?? "",
    shared_with: initial?.shared_with ?? [],
  };
}

function ProjectsPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: listProjects,
  });

  const { data: users = [] } = useQuery({
    queryKey: ["directory-users"],
    queryFn: () => listUsers(),
  });

  const upsert = useMutation({
    mutationFn: async (form: ProjectInput) => {
      const payload = {
        ...form,
        owner_id: form.owner_id || user?.id || null,
        has_github: Boolean(form.has_github),
        github_repo_url: form.has_github ? form.github_repo_url || null : null,
        shared_with: form.shared_with,
      };
      if (editing) {
        await updateProject(editing.id, payload);
      } else {
        await createProject(payload);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      setOpen(false);
      setEditing(null);
      toast.success(editing ? "Projeto atualizado" : "Projeto criado");
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      await deleteProject(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Projeto removido");
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  const allTags = Array.from(new Set(projects.flatMap((project) => project.tags ?? []))).sort();
  const visibleProjects = projects
    .filter((project) => statusFilter === "all" || project.status === statusFilter)
    .filter((project) => tagFilter === "all" || project.tags?.includes(tagFilter))
    .filter((project) => {
      const needle = search.trim().toLowerCase();
      return (
        !needle ||
        [project.name, project.description, project.project_type, ...(project.tags ?? [])]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(needle))
      );
    });
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Projetos</h1>
          <p className="text-sm text-muted-foreground">Gerencie projetos e subprojetos.</p>
        </div>
        <Dialog
          open={open}
          onOpenChange={(v) => {
            setOpen(v);
            if (!v) setEditing(null);
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-1.5 h-4 w-4" />
              Novo projeto
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? "Editar projeto" : "Novo projeto"}</DialogTitle>
            </DialogHeader>
            <ProjectForm
              key={editing?.id ?? "new"}
              initial={editing ?? undefined}
              ownerId={user?.id ?? null}
              projects={projects}
              users={users}
              onSubmit={(v) => upsert.mutate(v)}
              loading={upsert.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card">
        <CardContent className="p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-primary">
                <FolderKanban className="h-4 w-4" /> Central de projetos
              </div>
              <h2 className="font-display text-xl font-semibold">Tudo que move seu trabalho</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {projects.length} projetos - organize por status, tags e pessoas.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-background/40 px-4 py-2">
                <div className="text-lg font-semibold">
                  {projects.filter((p) => p.status === "em_andamento").length}
                </div>
                <div className="text-[10px] text-muted-foreground">Em andamento</div>
              </div>
              <div className="rounded-lg bg-background/40 px-4 py-2">
                <div className="text-lg font-semibold">
                  {projects.filter((p) => p.status === "concluido").length}
                </div>
                <div className="text-[10px] text-muted-foreground">Concluídos</div>
              </div>
              <div className="rounded-lg bg-background/40 px-4 py-2">
                <div className="text-lg font-semibold">{allTags.length}</div>
                <div className="text-[10px] text-muted-foreground">Tags</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="border-border/70">
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Buscar projetos, tipos ou tags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-44">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              {PROJECT_STATUSES.map((status) => (
                <SelectItem key={status.value} value={status.value}>
                  {status.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={tagFilter} onValueChange={setTagFilter}>
            <SelectTrigger className="w-40">
              <Tag className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Tag" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as tags</SelectItem>
              {allTags.map((tag) => (
                <SelectItem key={tag} value={tag}>
                  {tag}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : projects.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Nenhum projeto ainda. Crie o primeiro.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {visibleProjects.map((p) => (
            <Card key={p.id} className="bg-card hover:border-primary/40 transition-colors">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{p.name}</div>
                    {p.project_type && (
                      <div className="text-xs text-muted-foreground">{p.project_type}</div>
                    )}
                  </div>
                  <Badge variant="outline" className="text-[10px] shrink-0">
                    {labelOf(PROJECT_STATUSES, p.status)}
                  </Badge>
                </div>
                {p.description && (
                  <p className="text-xs leading-relaxed text-muted-foreground line-clamp-2">
                    {p.description}
                  </p>
                )}
                {p.tags?.length ? (
                  <div className="flex flex-wrap gap-1">
                    {p.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-[10px]">
                        <Tag className="mr-1 h-3 w-3" />
                        {tag}
                      </Badge>
                    ))}
                  </div>
                ) : null}
                <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                  <span>
                    <CalendarDays className="mr-1 inline h-3 w-3" />
                    {p.end_date_planned
                      ? new Date(p.end_date_planned).toLocaleDateString()
                      : "Sem prazo"}
                  </span>
                  {p.shared_with?.length ? (
                    <span>
                      <Users className="mr-1 inline h-3 w-3" />
                      Compartilhado com {p.shared_with.length}
                    </span>
                  ) : null}
                </div>
                {(p.github_repo_url || p.github_collaborators?.length) && (
                  <div className="space-y-1 rounded-md border border-border/60 bg-muted/20 p-2 text-[10px] text-muted-foreground">
                    {p.github_repo_url && (
                      <div className="truncate">GitHub: {p.github_repo_url}</div>
                    )}
                    {p.github_collaborators?.length ? (
                      <div>Colaboradores: {p.github_collaborators.join(", ")}</div>
                    ) : null}
                  </div>
                )}
                <div className="flex justify-end gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => {
                      setEditing(p);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive"
                    onClick={() => {
                      if (confirm("Excluir projeto?")) del.mutate(p.id);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ProjectForm({
  initial,
  ownerId,
  projects,
  users,
  onSubmit,
  loading,
}: {
  initial?: Project;
  ownerId: string | null;
  projects: Project[];
  users: DirectoryUser[];
  onSubmit: (v: ProjectInput) => void;
  loading: boolean;
}) {
  const [form, setForm] = useState(() => createProjectFormValues(initial, ownerId));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          ...form,
          parent_id: form.parent_id || null,
          owner_id: form.owner_id || ownerId || null,
          start_date: form.start_date || null,
          end_date_planned: form.end_date_planned || null,
          end_date_actual: form.end_date_actual || null,
          github_collaborators: form.has_github ? parseList(form.github_collaborators) : [],
          tags: parseList(form.tags),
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
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Tipo</Label>
          <Input
            value={form.project_type}
            onChange={(e) => setForm({ ...form, project_type: e.target.value })}
          />
        </div>
        <div>
          <Label>Status</Label>
          <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PROJECT_STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label>Projeto pai</Label>
        <Select
          value={form.parent_id || "none"}
          onValueChange={(v) => setForm({ ...form, parent_id: v === "none" ? "" : v })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">- Nenhum -</SelectItem>
            {projects
              .filter((p) => p.id !== initial?.id)
              .map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2 rounded-lg border border-border p-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.has_github}
            onChange={(e) => setForm({ ...form, has_github: e.target.checked })}
          />
          <span>Vínculo GitHub</span>
        </label>
        {form.has_github && (
          <div className="space-y-2">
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
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <Label>Início</Label>
          <Input
            type="date"
            value={form.start_date}
            onChange={(e) => setForm({ ...form, start_date: e.target.value })}
          />
        </div>
        <div>
          <Label>Fim previsto</Label>
          <Input
            type="date"
            value={form.end_date_planned}
            onChange={(e) => setForm({ ...form, end_date_planned: e.target.value })}
          />
        </div>
        <div>
          <Label>Fim real</Label>
          <Input
            type="date"
            value={form.end_date_actual}
            onChange={(e) => setForm({ ...form, end_date_actual: e.target.value })}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Tags</Label>
          <Input
            placeholder="produto, roadmap, cliente"
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
          />
        </div>
        <div>
          <Label>Compartilhar com</Label>
          <UserSharePicker
            users={users}
            selected={form.shared_with}
            onChange={(shared_with) => setForm({ ...form, shared_with })}
          />
        </div>
      </div>
      <div>
        <Label>Observações</Label>
        <Textarea
          rows={2}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={loading}>
          {initial ? "Salvar" : "Criar"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function UserSharePicker({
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
