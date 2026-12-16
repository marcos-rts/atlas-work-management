import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ExternalLink, Github, RefreshCw, Unplug } from "lucide-react";
import {
  disconnectGithub,
  getGithubConnection,
  listGithubItems,
  startGithubConnection,
  type GithubItem,
} from "@/integrations/api/personal";
import { useAuth } from "@/hooks/use-auth";
import { ConfirmAction } from "@/components/confirm-action";
import { GithubIssueActivityDialog } from "@/components/github-issue-activity-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/error-message";

export const Route = createFileRoute("/_authenticated/github")({
  head: () => ({ meta: [{ title: "GitHub pessoal - Atlas" }] }),
  component: GithubPage,
});

function GithubPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [kind, setKind] = useState<"issues" | "pulls">("issues");
  const [scope, setScope] = useState<"assigned" | "created">("assigned");
  const [state, setState] = useState<"open" | "closed" | "all">("open");
  const [activityDialog, setActivityDialog] = useState<{
    issue: GithubItem;
    mode: "create" | "link";
  } | null>(null);
  const connection = useQuery({ queryKey: ["github-connection"], queryFn: getGithubConnection });
  const items = useQuery({
    queryKey: ["github-items", kind, scope, state],
    queryFn: () => listGithubItems({ kind, scope, state }),
    enabled: Boolean(connection.data?.connected),
    staleTime: 60_000,
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("github");
    if (!result) return;
    if (result === "connected") {
      toast.success("Conta GitHub conectada.");
      void queryClient.invalidateQueries({ queryKey: ["github-connection"] });
    } else if (result === "denied") {
      toast.message("Conexão cancelada. Nenhum dado foi importado.");
    } else {
      toast.error("Não foi possível conectar ao GitHub. Confira a configuração e tente novamente.");
    }
    window.history.replaceState({}, "", `${window.location.pathname}${window.location.hash}`);
  }, [queryClient]);

  const connect = useMutation({
    mutationFn: startGithubConnection,
    onSuccess: (result) => window.location.assign(result.authorization_url),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
  const disconnect = useMutation({
    mutationFn: disconnectGithub,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["github-connection"] });
      queryClient.removeQueries({ queryKey: ["github-items"] });
      toast.success("Conta GitHub desconectada.");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const connected = connection.data?.connected ?? false;
  const appConfigured = connection.data?.app_configured ?? false;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">GitHub pessoal</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Veja suas Issues e Pull Requests sem sair do Atlas.
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
          <div className="flex min-w-0 items-center gap-3">
            {connection.data?.avatar_url ? (
              <img
                src={connection.data.avatar_url}
                alt=""
                className="h-10 w-10 rounded-full border"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="grid h-10 w-10 place-items-center rounded-full bg-muted">
                <Github className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="font-medium">
                {connection.isLoading
                  ? "Verificando conexão…"
                  : connected
                    ? `Conectado como @${connection.data?.login}`
                    : "Nenhuma conta conectada"}
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                As Issues e PRs são carregadas com a sua conta e só aparecem para você.
              </p>
            </div>
          </div>
          {connected ? (
            <ConfirmAction
              title="Desconectar o GitHub?"
              description="O Atlas apagará os tokens salvos desta conta e deixará de carregar Issues e PRs para você."
              onConfirm={() => disconnect.mutate()}
              confirmLabel="Desconectar"
              trigger={
                <Button variant="outline" disabled={disconnect.isPending}>
                  <Unplug className="mr-1.5 h-4 w-4" /> Desconectar
                </Button>
              }
            />
          ) : (
            <Button
              onClick={() => connect.mutate()}
              disabled={connect.isPending || connection.isLoading || !appConfigured}
            >
              <Github className="mr-1.5 h-4 w-4" />
              {connect.isPending ? "Abrindo GitHub…" : "Conectar minha conta"}
            </Button>
          )}
        </CardContent>
      </Card>

      {!appConfigured && !connection.isLoading && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Integração ainda não configurada</CardTitle>
            <CardDescription>
              Um administrador precisa cadastrar a GitHub App em Gestão de usuários. A conexão
              pessoal fica separada para cada conta do Atlas.
            </CardDescription>
          </CardHeader>
          {user?.roles?.includes("admin") && (
            <CardContent className="pt-0">
              <Button asChild variant="outline" size="sm">
                <a href="/users">Configurar integração</a>
              </Button>
            </CardContent>
          )}
        </Card>
      )}

      {connected && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Trabalho no GitHub</CardTitle>
            <CardDescription>
              Repositórios associados aos projetos do Atlas aparecem identificados na lista. O
              acesso é somente para leitura.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs
                value={kind}
                onValueChange={(value) => setKind(value === "pulls" ? "pulls" : "issues")}
              >
                <TabsList>
                  <TabsTrigger value="issues">Issues</TabsTrigger>
                  <TabsTrigger value="pulls">Pull Requests</TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="flex flex-wrap gap-2">
                <Select
                  value={scope}
                  onValueChange={(value) => setScope(value === "created" ? "created" : "assigned")}
                >
                  <SelectTrigger className="w-44" aria-label="Filtrar itens do GitHub">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="assigned">Atribuídos a mim</SelectItem>
                    <SelectItem value="created">Criados por mim</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={state} onValueChange={(value) => setState(value as typeof state)}>
                  <SelectTrigger className="w-36" aria-label="Filtrar pelo estado">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Abertos</SelectItem>
                    <SelectItem value="closed">Fechados</SelectItem>
                    <SelectItem value="all">Todos</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Atualizar lista do GitHub"
                  onClick={() => void items.refetch()}
                  disabled={items.isFetching}
                >
                  <RefreshCw className={`h-4 w-4 ${items.isFetching ? "animate-spin" : ""}`} />
                </Button>
              </div>
            </div>

            {items.isLoading ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Carregando do GitHub…
              </p>
            ) : items.isError ? (
              <div className="rounded-lg border border-dashed px-4 py-10 text-center">
                <p className="font-medium">Não foi possível carregar os itens</p>
                <p className="mt-1 text-sm text-muted-foreground">{getErrorMessage(items.error)}</p>
                <Button
                  className="mt-4"
                  size="sm"
                  variant="outline"
                  onClick={() => void items.refetch()}
                >
                  Tentar novamente
                </Button>
              </div>
            ) : items.data?.data.length ? (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  {items.data.total} resultados do GitHub
                </p>
                {items.data.data.map((item) => (
                  <GithubItemCard
                    key={item.id}
                    item={item}
                    onActivityAction={(mode) => setActivityDialog({ issue: item, mode })}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed px-4 py-10 text-center">
                <p className="font-medium">Nenhum item encontrado</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Tente alternar entre itens atribuídos e criados por você, ou mudar o estado.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
      {activityDialog && (
        <GithubIssueActivityDialog
          issue={activityDialog.issue}
          mode={activityDialog.mode}
          onClose={() => setActivityDialog(null)}
          onLinked={(id) => {
            queryClient.setQueriesData<Awaited<ReturnType<typeof listGithubItems>>>(
              { queryKey: ["github-items"] },
              (data) =>
                data && {
                  ...data,
                  data: data.data.map((item) =>
                    item.id === activityDialog.issue.id ? { ...item, activity_id: id } : item,
                  ),
                },
            );
            setActivityDialog(null);
          }}
        />
      )}
    </div>
  );
}

function GithubItemCard({
  item,
  onActivityAction,
}: {
  item: GithubItem;
  onActivityAction: (mode: "create" | "link") => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-background p-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={item.state === "open" ? "secondary" : "outline"}>
            {item.state === "open" ? "Aberto" : "Fechado"}
          </Badge>
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {item.title}
          </a>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>
            {item.repository} #{item.number}
          </span>
          {item.project_name && <span>Projeto: {item.project_name}</span>}
          <span>{item.comments} comentários</span>
          <span>Atualizado {new Date(item.updated_at).toLocaleDateString()}</span>
        </div>
        {item.labels.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {item.labels.slice(0, 5).map((label) => (
              <Badge key={label} variant="outline" className="text-[10px]">
                {label}
              </Badge>
            ))}
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap gap-1 sm:justify-end">
        {!item.is_pull_request &&
          item.repository &&
          (item.activity_id ? (
            <Button asChild size="sm" variant="outline">
              <Link to="/activities" search={{ activity: item.activity_id }}>
                Abrir atividade
              </Link>
            </Button>
          ) : (
            <>
              <Button size="sm" variant="outline" onClick={() => onActivityAction("create")}>
                Criar atividade
              </Button>
              <Button size="sm" variant="outline" onClick={() => onActivityAction("link")}>
                Vincular a atividade
              </Button>
            </>
          ))}
        <Button asChild size="sm" variant="ghost">
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`Abrir ${item.title} no GitHub`}
          >
            GitHub <ExternalLink className="ml-1 h-3.5 w-3.5" />
          </a>
        </Button>
      </div>
    </div>
  );
}
