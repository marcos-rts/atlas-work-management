import { createFileRoute, isRedirect, redirect } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Database, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSetupStatus, saveDatabaseConfig } from "@/integrations/api/setup";
import { getErrorMessage } from "@/lib/error-message";

export const Route = createFileRoute("/install")({
  head: () => ({ meta: [{ title: "Instalação inicial - Atlas" }] }),
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    try {
      if (!(await getSetupStatus()).required) throw redirect({ to: "/" });
    } catch (error) {
      if (isRedirect(error)) throw error;
    }
  },
  component: InstallPage,
});

function InstallPage() {
  const [token, setToken] = useState("");
  const [host, setHost] = useState("127.0.0.1");
  const [port, setPort] = useState("3306");
  const [database, setDatabase] = useState("atlas");
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedDatabase, setSavedDatabase] = useState("");

  useEffect(() => {
    getSetupStatus()
      .then((status) => {
        if (!status.required) window.location.replace("/");
      })
      .catch(() => undefined);
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const result = await saveDatabaseConfig({
        token: token.trim(),
        host: host.trim(),
        port: Number(port),
        database: database.trim(),
        user: user.trim(),
        password,
      });
      setSavedDatabase(result.database);
      setPassword("");
      setToken("");
    } catch (cause) {
      setError(getErrorMessage(cause, "Não foi possível salvar a configuração."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <Card className="w-full max-w-xl border-border bg-card">
        <CardHeader>
          <div className="mb-2 grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
            {savedDatabase ? <ShieldCheck className="h-5 w-5" /> : <Database className="h-5 w-5" />}
          </div>
          <CardTitle className="font-display text-2xl">
            {savedDatabase ? "Banco conectado" : "Instalação inicial do Atlas"}
          </CardTitle>
          <CardDescription>
            {savedDatabase
              ? `O banco “${savedDatabase}” foi criado ou conectado, as tabelas foram instaladas e a configuração foi salva no servidor.`
              : "Informe os dados do MySQL ou MariaDB. O Atlas cria o banco, instala as tabelas e salva a configuração."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {savedDatabase ? (
            <div className="space-y-4 text-sm text-muted-foreground">
              <p>
                O arquivo de configuração fica no diretório privado da conta que executa a API, fora
                da pasta pública do frontend.
              </p>
              <p>
                As tabelas e estruturas iniciais já estão instaladas. Copie o código de primeiro
                administrador que apareceu nos logs da API e use-o na tela de autenticação.
              </p>
              <Button asChild className="w-full">
                <a href="/auth">Ir para o cadastro</a>
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="install-token">Código de instalação</Label>
                <Input
                  id="install-token"
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                  autoComplete="off"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Copie o código de uso único dos logs de inicialização do backend. Em produção,
                  abra esta página por HTTPS.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="db-host">Host</Label>
                  <Input
                    id="db-host"
                    value={host}
                    onChange={(event) => setHost(event.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="db-port">Porta</Label>
                  <Input
                    id="db-port"
                    type="number"
                    min="1"
                    max="65535"
                    value={port}
                    onChange={(event) => setPort(event.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="db-name">Nome do banco</Label>
                  <Input
                    id="db-name"
                    value={database}
                    onChange={(event) => setDatabase(event.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="db-user">Usuário do banco</Label>
                  <Input
                    id="db-user"
                    value={user}
                    onChange={(event) => setUser(event.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="db-password">Senha do banco</Label>
                  <Input
                    id="db-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                  />
                </div>
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button
                className="w-full"
                type="submit"
                disabled={saving || token.length !== 64 || !user.trim()}
              >
                {saving ? "Criando banco e instalando tabelas…" : "Instalar Atlas"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
