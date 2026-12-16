import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  createManagedUser,
  getCurrentUser,
  getEmailConfig,
  listManagedUsers,
  updateEmailConfig,
  updateManagedUser,
} from "@/integrations/api/auth";
import {
  getGithubAppConfig,
  updateGithubAppConfig,
  type GithubIssueSyncMode,
} from "@/integrations/api/personal";
import { getErrorMessage } from "@/lib/error-message";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/users")({
  head: () => ({ meta: [{ title: "Usuários - Atlas" }] }),
  beforeLoad: async () => {
    const user = await getCurrentUser();
    if (!user) throw redirect({ to: "/auth" });
    if (!user.roles?.includes("admin")) throw redirect({ to: "/dashboard" });
  },
  component: UsersPage,
});

function UsersPage() {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [savingEmailConfig, setSavingEmailConfig] = useState(false);
  const [savingGithubConfig, setSavingGithubConfig] = useState(false);
  const [editedSyncMode, setEditedSyncMode] = useState<GithubIssueSyncMode>();
  const { data, isLoading } = useQuery({
    queryKey: ["managed-users"],
    queryFn: listManagedUsers,
  });
  const { data: emailConfig } = useQuery({ queryKey: ["email-config"], queryFn: getEmailConfig });
  const { data: githubAppConfig, isPending: loadingGithubConfig } = useQuery({
    queryKey: ["github-app-config"],
    queryFn: getGithubAppConfig,
  });
  const githubSyncMode = editedSyncMode ?? githubAppConfig?.issue_sync_mode ?? "webhook";
  const users = data?.data ?? [];

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSaving(true);
    try {
      await createManagedUser({
        full_name: String(form.get("full_name") ?? "").trim(),
        email: String(form.get("email") ?? "").trim(),
        password: String(form.get("password") ?? ""),
        role: String(form.get("role") ?? "usuario") as "admin" | "gestor" | "usuario",
      });
      formElement.reset();
      await queryClient.invalidateQueries({ queryKey: ["managed-users"] });
      toast.success("Usuário criado.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível criar o usuário."));
    } finally {
      setSaving(false);
    }
  }

  async function handleEmailConfig(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSavingEmailConfig(true);
    try {
      await updateEmailConfig({
        resend_api_key: String(form.get("resend_api_key") ?? "").trim(),
        mail_from: String(form.get("mail_from") ?? "").trim(),
        public_app_url: String(form.get("public_app_url") ?? "").trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ["email-config"] });
      formElement.reset();
      toast.success("Configuração de e-mail salva com segurança no servidor.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível salvar o e-mail."));
    } finally {
      setSavingEmailConfig(false);
    }
  }

  async function handleGithubAppConfig(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSavingGithubConfig(true);
    try {
      const privateKey = form.get("github_app_private_key");
      if (privateKey instanceof File && privateKey.size > 16_384) {
        throw new Error("Selecione o arquivo PEM gerado pela GitHub App.");
      }
      await updateGithubAppConfig({
        client_id: String(form.get("github_client_id") ?? "").trim(),
        client_secret: String(form.get("github_client_secret") ?? "").trim() || undefined,
        webhook_secret: String(form.get("github_webhook_secret") ?? "").trim() || undefined,
        private_key:
          privateKey instanceof File && privateKey.size ? await privateKey.text() : undefined,
        issue_sync_mode: githubSyncMode,
        redirect_uri: String(form.get("github_redirect_uri") ?? "").trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ["github-app-config"] });
      formElement.reset();
      setEditedSyncMode(undefined);
      toast.success("Configuração do GitHub App salva no servidor.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível salvar a configuração do GitHub."));
    } finally {
      setSavingGithubConfig(false);
    }
  }

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      role,
      is_active,
    }: {
      id: string;
      role?: "admin" | "gestor" | "usuario";
      is_active?: boolean;
    }) => updateManagedUser(id, { role, is_active }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["managed-users"] });
      toast.success("Acesso atualizado.");
    },
    onError: (error) => toast.error(getErrorMessage(error, "Não foi possível atualizar o acesso.")),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Gestão de usuários</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Crie contas, altere papéis e suspenda acessos.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Novo usuário</CardTitle>
          <CardDescription>A senha inicial precisa ter pelo menos 12 caracteres.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="full_name">Nome</Label>
              <Input id="full_name" name="full_name" required minLength={2} maxLength={100} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" name="email" type="email" required maxLength={255} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha inicial</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                minLength={12}
                maxLength={72}
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Papel</Label>
              <select
                id="role"
                name="role"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="usuario">Usuário</option>
                <option value="gestor">Gestor</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
            <Button type="submit" className="md:col-span-2" disabled={saving}>
              {saving ? "Criando…" : "Criar usuário"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contas cadastradas</CardTitle>
          <CardDescription>
            Alterações de papel invalidam as sessões ativas do usuário.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando usuários…</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-muted-foreground">
                  <tr>
                    <th className="py-3 pr-4">Usuário</th>
                    <th className="py-3 pr-4">Papel</th>
                    <th className="py-3 pr-4">Acesso</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b last:border-0">
                      <td className="py-3 pr-4">
                        <div className="font-medium">{user.full_name ?? user.email}</div>
                        <div className="text-xs text-muted-foreground">{user.email}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          aria-label={`Papel de ${user.email}`}
                          value={user.roles[0] ?? "usuario"}
                          onChange={(event) =>
                            updateMutation.mutate({
                              id: user.id,
                              role: event.target.value as "admin" | "gestor" | "usuario",
                            })
                          }
                          className="h-8 rounded-md border border-input bg-background px-2"
                        >
                          <option value="usuario">Usuário</option>
                          <option value="gestor">Gestor</option>
                          <option value="admin">Administrador</option>
                        </select>
                      </td>
                      <td className="py-3 pr-4">
                        <Button
                          variant={user.is_active ? "outline" : "destructive"}
                          size="sm"
                          onClick={() =>
                            updateMutation.mutate({ id: user.id, is_active: !user.is_active })
                          }
                          disabled={updateMutation.isPending}
                        >
                          {user.is_active ? "Ativo" : "Suspenso"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {!users.length && (
                    <tr>
                      <td colSpan={3} className="py-6 text-center text-muted-foreground">
                        Nenhum usuário cadastrado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>GitHub pessoal</CardTitle>
          <CardDescription>
            Configure a GitHub App usada para que cada pessoa conecte a própria conta. O segredo
            fica no servidor; tokens e itens do GitHub ficam isolados por usuário.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">
            Crie uma GitHub App com permissão de leitura para Metadata, Issues e Pull requests. Use
            a URL de retorno abaixo no campo Callback URL da App.
          </div>
          <form
            key={`${githubAppConfig?.client_id ?? ""}:${githubAppConfig?.redirect_uri ?? ""}`}
            onSubmit={handleGithubAppConfig}
            className="grid gap-4 md:grid-cols-2"
          >
            <div className="space-y-2">
              <Label htmlFor="github_client_id">Client ID</Label>
              <Input
                id="github_client_id"
                name="github_client_id"
                required
                maxLength={255}
                defaultValue={githubAppConfig?.client_id}
                autoComplete="off"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="github_client_secret">Client secret</Label>
              <Input
                id="github_client_secret"
                name="github_client_secret"
                type="password"
                required={!githubAppConfig?.client_secret_configured}
                minLength={1}
                maxLength={500}
                placeholder={
                  githubAppConfig?.client_secret_configured
                    ? "Já salvo; deixe em branco para manter"
                    : "Client secret da GitHub App"
                }
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="github_redirect_uri">Callback URL do login</Label>
              <Input
                id="github_redirect_uri"
                name="github_redirect_uri"
                type="url"
                required
                maxLength={500}
                defaultValue={githubAppConfig?.redirect_uri}
                placeholder="https://atlas.exemplo.com/api/github/callback"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="github_issue_sync_mode">Como acompanhar o fechamento de Issues</Label>
              <select
                id="github_issue_sync_mode"
                value={githubSyncMode}
                disabled={savingGithubConfig || loadingGithubConfig}
                onChange={(event) =>
                  setEditedSyncMode(event.target.value === "polling" ? "polling" : "webhook")
                }
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="webhook">Webhook</option>
                <option value="polling">Consulta a cada 2 minutos (Atlas privado)</option>
              </select>
            </div>
            {githubSyncMode === "polling" ? (
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="github_app_private_key">Chave privada da GitHub App (.pem)</Label>
                <Input
                  id="github_app_private_key"
                  name="github_app_private_key"
                  type="file"
                  accept=".pem"
                  required={!githubAppConfig?.private_key_configured}
                />
                <p className="text-xs text-muted-foreground">
                  {githubAppConfig?.private_key_configured
                    ? "Chave salva. Selecione outro arquivo para trocá-la."
                    : "Na GitHub App, gere uma chave em General → Private keys e selecione o arquivo baixado."}
                </p>
              </div>
            ) : (
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="github_webhook_secret">Segredo do webhook</Label>
                <Input
                  id="github_webhook_secret"
                  name="github_webhook_secret"
                  type="password"
                  maxLength={500}
                  autoComplete="new-password"
                  placeholder={
                    githubAppConfig?.webhook_secret_configured
                      ? "Já salvo"
                      : "Secret do webhook da GitHub App"
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Use o mesmo segredo na GitHub App e configure a URL do webhook do Atlas com o
                  caminho <code>/api/github/webhook</code>.
                </p>
              </div>
            )}
            <Button
              type="submit"
              className="md:col-span-2"
              disabled={savingGithubConfig || loadingGithubConfig}
            >
              {savingGithubConfig ? "Salvando…" : "Salvar integração GitHub"}
            </Button>
          </form>
          <p className="text-xs text-muted-foreground">
            Cada usuário autoriza a própria conta para consultar Issues e Pull Requests.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recuperação de senha por e-mail</CardTitle>
          <CardDescription>
            {emailConfig?.configured
              ? `Ativo: mensagens serão enviadas como ${emailConfig.mail_from}.`
              : "Configure o Resend para que os links de redefinição cheguem aos usuários."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            key={`${emailConfig?.mail_from ?? ""}:${emailConfig?.public_app_url ?? ""}`}
            onSubmit={handleEmailConfig}
            className="grid gap-4 md:grid-cols-2"
          >
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="resend_api_key">Chave de envio do Resend</Label>
              <Input
                id="resend_api_key"
                name="resend_api_key"
                type="password"
                required
                minLength={10}
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mail_from">Remetente verificado</Label>
              <Input
                id="mail_from"
                name="mail_from"
                type="email"
                defaultValue={emailConfig?.mail_from}
                required
                placeholder="noreply@seudominio.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="public_app_url">Endereço público do Atlas</Label>
              <Input
                id="public_app_url"
                name="public_app_url"
                type="url"
                defaultValue={emailConfig?.public_app_url}
                required
                placeholder="https://atlas.exemplo.com"
              />
            </div>
            <Button type="submit" className="md:col-span-2" disabled={savingEmailConfig}>
              {savingEmailConfig ? "Salvando…" : "Salvar configuração de e-mail"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
