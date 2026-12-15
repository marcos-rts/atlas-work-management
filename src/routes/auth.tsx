import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import {
  createInitialAdmin,
  getBootstrapStatus,
  getCurrentUser,
  requestPasswordReset,
  signIn,
} from "@/integrations/api/auth";
import { getErrorMessage } from "@/lib/error-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [{ title: "Entrar - Atlas" }, { name: "description", content: "Acesse o Atlas" }],
  }),
  component: AuthPage,
});

const emailSchema = z.string().trim().email("E-mail inválido").max(255);
const passwordSchema = z.string().min(12, "Use ao menos 12 caracteres").max(72);
const loginPasswordSchema = z.string().min(1).max(72);
const nameSchema = z.string().trim().min(2, "Nome muito curto").max(100);

function AuthPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"signin" | "signup" | "forgot">("signin");
  const [bootstrapRequired, setBootstrapRequired] = useState(false);

  useEffect(() => {
    getBootstrapStatus()
      .then(({ required }) => {
        setBootstrapRequired(required);
        if (required) setTab("signup");
      })
      .catch(() => setBootstrapRequired(false));
    getCurrentUser().then((user) => {
      if (user) navigate({ to: "/activities" });
    });
  }, [navigate]);

  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      const email = emailSchema.parse(fd.get("email"));
      const password = loginPasswordSchema.parse(fd.get("password"));
      setLoading(true);
      const user = await signIn({ email, password });
      queryClient.setQueryData(["auth", "me"], user);
      toast.success("Bem-vindo de volta!");
      navigate({ to: "/activities" });
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Erro ao entrar"));
    } finally {
      setLoading(false);
    }
  }

  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      const full_name = nameSchema.parse(fd.get("name"));
      const email = emailSchema.parse(fd.get("email"));
      const password = passwordSchema.parse(fd.get("password"));
      const code = z.string().length(64, "Informe o código de instalação").parse(fd.get("code"));
      setLoading(true);
      await createInitialAdmin({ code, full_name, email, password });
      setBootstrapRequired(false);
      setTab("signin");
      toast.success("Administrador criado. Entre com a conta recém-criada.");
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Erro ao cadastrar"));
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      const email = emailSchema.parse(fd.get("email"));
      setLoading(true);
      await requestPasswordReset({ email });
      toast.success("Se o e-mail existir, o link foi solicitado com sucesso.");
      setTab("signin");
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Erro ao solicitar redefinição"));
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    toast("Login com Google fica em backlog por enquanto.");
  }

  return (
    <div className="grid min-h-screen bg-background px-4 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(360px,480px)] lg:px-0 lg:py-0">
      <section className="relative hidden overflow-hidden bg-sidebar px-12 py-10 text-sidebar-foreground lg:flex lg:flex-col lg:justify-between xl:px-20">
        <Link to="/" className="relative z-10 flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-amber-300 font-display text-lg font-extrabold text-[#263c37]">
            A
          </div>
          <span className="font-display text-lg font-extrabold tracking-tight">atlas</span>
        </Link>
        <div className="relative z-10 max-w-xl pb-10">
          <div className="mb-5 text-[10px] font-semibold uppercase tracking-[0.22em] text-amber-300">
            Espaço de trabalho
          </div>
          <h1 className="font-display text-5xl font-bold leading-[1.05] tracking-[-0.055em] xl:text-6xl">
            Tudo em curso.
            <br />
            No seu lugar.
          </h1>
          <p className="mt-6 max-w-md text-sm leading-6 text-sidebar-foreground/70">
            Entre para acompanhar projetos, priorizar atividades e dar visibilidade ao trabalho da
            equipe.
          </p>
          <div className="mt-10 flex items-center gap-3 border-t border-sidebar-border pt-5 text-xs text-sidebar-foreground/60">
            <span className="h-2 w-2 rounded-full bg-amber-300" />
            Gestão de trabalho com contexto e continuidade
          </div>
        </div>
        <div className="absolute -bottom-20 -right-20 h-96 w-96 rounded-full border border-sidebar-foreground/10" />
        <div className="absolute -bottom-8 -right-8 h-72 w-72 rounded-full border border-sidebar-foreground/10" />
        <div className="relative z-10 text-[10px] text-sidebar-foreground/45">
          ATLAS · OPERAÇÕES
        </div>
      </section>

      <section className="grid place-items-center px-1 lg:px-10 xl:px-14">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-7 flex items-center justify-center gap-3 lg:hidden">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary font-display text-lg font-extrabold text-primary-foreground">
              A
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight">atlas</span>
          </Link>

          <div className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
            <Tabs
              value={tab}
              onValueChange={(v) =>
                setTab(v === "signin" || v === "signup" || v === "forgot" ? v : "signin")
              }
            >
              <TabsList
                className={`grid w-full ${bootstrapRequired ? "grid-cols-3" : "grid-cols-2"}`}
              >
                <TabsTrigger value="signin">Entrar</TabsTrigger>
                {bootstrapRequired && <TabsTrigger value="signup">Primeiro admin</TabsTrigger>}
                <TabsTrigger value="forgot">Recuperar</TabsTrigger>
              </TabsList>

              <TabsContent value="signin" className="mt-6">
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">E-mail</Label>
                    <Input id="email" name="email" type="email" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Senha</Label>
                    <Input id="password" name="password" type="password" required />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Entrar
                  </Button>
                </form>
              </TabsContent>

              {bootstrapRequired && (
                <TabsContent value="signup" className="mt-6">
                  <form onSubmit={handleSignUp} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="bootstrap-code">Código de primeiro administrador</Label>
                      <Input
                        id="bootstrap-code"
                        name="code"
                        autoComplete="off"
                        required
                        minLength={64}
                        maxLength={64}
                      />
                      <p className="text-xs text-muted-foreground">
                        O código de uso único aparece nos logs de inicialização da API.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="name">Nome completo</Label>
                      <Input id="name" name="name" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="su-email">E-mail</Label>
                      <Input id="su-email" name="email" type="email" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="su-password">Senha</Label>
                      <Input
                        id="su-password"
                        name="password"
                        type="password"
                        required
                        minLength={6}
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={loading}>
                      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Criar conta
                    </Button>
                  </form>
                </TabsContent>
              )}

              <TabsContent value="forgot" className="mt-6">
                <form onSubmit={handleForgot} className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Informe seu e-mail para receber o link de redefinição.
                  </p>
                  <div className="space-y-2">
                    <Label htmlFor="fg-email">E-mail</Label>
                    <Input id="fg-email" name="email" type="email" required />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Enviar link
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">ou</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <Button variant="outline" className="w-full" onClick={handleGoogle} disabled={loading}>
              <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Continuar com Google
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
