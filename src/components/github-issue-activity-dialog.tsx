import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { listActivities, listProjects, type Project } from "@/integrations/api/domain";
import {
  attachGithubIssue,
  getGithubIssueDraft,
  type GithubIssueDraft,
  type GithubItem,
} from "@/integrations/api/personal";
import { getErrorMessage } from "@/lib/error-message";

type LinkInput = Parameters<typeof attachGithubIssue>[1];

export function GithubIssueActivityDialog({
  issue,
  mode,
  onLinked,
  onClose,
}: {
  issue: Pick<GithubItem, "repository" | "number" | "url">;
  mode: "create" | "link";
  onLinked: (id: string) => void;
  onClose: () => void;
}) {
  const create = mode === "create";
  const qc = useQueryClient();
  const preview = useQuery({
    queryKey: ["github-issue-draft", issue.repository, issue.number],
    queryFn: () => getGithubIssueDraft(issue),
    enabled: create,
    gcTime: 0,
  });
  const projects = useQuery({ queryKey: ["projects-min"], queryFn: listProjects });
  const save = useMutation({
    mutationFn: (input: LinkInput) => attachGithubIssue(issue, input),
    onSuccess: ({ id, already_linked }) => {
      void qc.invalidateQueries({ queryKey: ["github-items"] });
      void qc.invalidateQueries({ queryKey: ["activities"] });
      toast.success(
        already_linked
          ? "Esta Issue já estava vinculada."
          : create
            ? "Atividade criada a partir da Issue."
            : "Issue vinculada à atividade.",
      );
      onLinked(id);
    },
  });
  const projectsById = new Map(projects.data?.map((project) => [project.id, project.name]));

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{create ? "Criar atividade" : "Vincular a uma atividade"}</DialogTitle>
          <DialogDescription>
            <a href={issue.url} target="_blank" rel="noreferrer" className="underline">
              {issue.repository} #{issue.number}
            </a>
            {create
              ? " · Revise o conteúdo antes de disponibilizá-lo conforme as permissões do Atlas."
              : " · Escolha a atividade que já representa este trabalho."}
          </DialogDescription>
        </DialogHeader>
        {create ? (
          preview.isError || projects.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {getErrorMessage(preview.error ?? projects.error)}
            </p>
          ) : preview.data && projects.data ? (
            <IssueDraftForm
              draft={preview.data}
              projects={projects.data}
              onSubmit={save.mutate}
              pending={save.isPending}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Carregando dados da Issue…</p>
          )
        ) : (
          <ActivityLinkForm
            issue={issue}
            projects={projectsById}
            onSubmit={save.mutate}
            pending={save.isPending}
          />
        )}
        {save.isError && (
          <p role="alert" className="text-sm text-destructive">
            {getErrorMessage(save.error)}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

function IssueDraftForm({
  draft,
  projects,
  onSubmit,
  pending,
}: {
  draft: GithubIssueDraft;
  projects: Project[];
  onSubmit: (input: LinkInput) => void;
  pending: boolean;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSubmit({
      activity: {
        name: String(data.get("name")).trim(),
        description: String(data.get("description")),
        project_id: String(data.get("project_id") || "") || null,
      },
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="github-activity-name">Nome</Label>
        <Input
          id="github-activity-name"
          name="name"
          required
          maxLength={255}
          defaultValue={draft.title}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="github-activity-description">Descrição</Label>
        <Textarea
          id="github-activity-description"
          name="description"
          rows={5}
          maxLength={5000}
          defaultValue={draft.description}
        />
        {draft.description_truncated && (
          <p className="text-xs text-muted-foreground">
            O Atlas importa até 5.000 caracteres. A descrição completa está na Issue.
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="github-activity-project">Projeto</Label>
        <select
          id="github-activity-project"
          name="project_id"
          defaultValue={draft.project_id ?? ""}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
        >
          <option value="">Sem projeto</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </div>
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Criando…" : "Criar atividade"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ActivityLinkForm({
  issue,
  projects,
  onSubmit,
  pending,
}: {
  issue: Pick<GithubItem, "repository" | "number" | "url">;
  projects: Map<string, string>;
  onSubmit: (input: LinkInput) => void;
  pending: boolean;
}) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const activities = useQuery({
    queryKey: ["activities", "editable"],
    queryFn: () => listActivities({ editable_only: "1" }),
  });
  const normalizeUrl = (url: string) => url.trim().replace(/\/+$/, "").toLowerCase();
  const query = search.trim().toLocaleLowerCase();
  const candidates = (activities.data ?? []).filter(
    (activity) =>
      !activity.github_issue_id &&
      (!activity.github_issue_url ||
        normalizeUrl(activity.github_issue_url) === normalizeUrl(issue.url)) &&
      activity.name.toLocaleLowerCase().includes(query),
  );

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (candidates.some((activity) => activity.id === selected))
          onSubmit({ activity_id: selected });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="github-activity-search">Buscar atividade pelo nome</Label>
        <Input
          id="github-activity-search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setSelected("");
          }}
        />
      </div>
      {activities.isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando atividades…</p>
      ) : activities.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {getErrorMessage(activities.error)}
        </p>
      ) : candidates.length ? (
        <fieldset className="max-h-56 space-y-1 overflow-y-auto rounded-md border p-2">
          <legend className="sr-only">Atividade para vincular</legend>
          {candidates.map((activity) => (
            <label
              key={activity.id}
              className="flex cursor-pointer items-start gap-2 rounded p-2 text-sm hover:bg-muted"
            >
              <input
                type="radio"
                name="activity"
                value={activity.id}
                checked={selected === activity.id}
                onChange={() => setSelected(activity.id)}
                className="mt-1"
              />
              <span>
                <span className="block">{activity.name}</span>
                {activity.project_id && (
                  <span className="text-xs text-muted-foreground">
                    {projects.get(activity.project_id)}
                  </span>
                )}
              </span>
            </label>
          ))}
        </fieldset>
      ) : (
        <p className="text-sm text-muted-foreground">Nenhuma atividade disponível para vincular.</p>
      )}
      <DialogFooter>
        <Button
          type="submit"
          disabled={pending || !candidates.some((activity) => activity.id === selected)}
        >
          {pending ? "Vinculando…" : "Vincular Issue"}
        </Button>
      </DialogFooter>
    </form>
  );
}
