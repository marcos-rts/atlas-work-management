import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  listProjects,
  createProject,
  updateProject,
  deleteProject,
  type Project,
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
import { Plus, Pencil, Trash2 } from "lucide-react";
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
  };
}

function ProjectsPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: listProjects,
  });

  const upsert = useMutation({
    mutationFn: async (form: ProjectFormValues) => {
      const payload = {
        ...form,
        owner_id: form.owner_id || user?.id || null,
        has_github: Boolean(form.has_github),
        github_repo_url: form.has_github ? form.github_repo_url || null : null,
        github_collaborators: form.has_github ? parseList(form.github_collaborators) : [],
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
              onSubmit={(v) => upsert.mutate(v)}
              loading={upsert.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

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
          {projects.map((p) => (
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
                  <p className="text-xs text-muted-foreground line-clamp-2">{p.description}</p>
                )}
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
  onSubmit,
  loading,
}: {
  initial?: Project;
  ownerId: string | null;
  projects: Project[];
  onSubmit: (v: ProjectFormValues) => void;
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
