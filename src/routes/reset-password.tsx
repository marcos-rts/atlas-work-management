import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { confirmPasswordReset } from "@/integrations/api/auth";
import { getErrorMessage } from "@/lib/error-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({
  component: ResetPassword,
});

const passwordSchema = z.string().min(12, "Use ao menos 12 caracteres").max(72);

function ResetPassword() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState("");

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const search = new URLSearchParams(window.location.search);
    const nextToken = fragment.get("token") ?? search.get("token") ?? "";
    setToken(nextToken);
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);

    try {
      const nextToken = String(fd.get("token") ?? token).trim();
      const password = passwordSchema.parse(fd.get("password"));
      const passwordConfirmation = passwordSchema.parse(fd.get("password_confirmation"));

      if (password !== passwordConfirmation) {
        toast.error("As senhas não conferem.");
        return;
      }

      setLoading(true);
      await confirmPasswordReset({ token: nextToken, password });
      toast.success("Senha redefinida com sucesso.");
      navigate({ to: "/auth" });
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Erro ao redefinir a senha"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid place-items-center px-4 bg-background">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
      >
        <h1 className="font-display text-xl font-semibold">Redefinir senha</h1>
        <p className="text-sm text-muted-foreground">
          Use o link enviado por e-mail e informe uma nova senha com pelo menos 12 caracteres.
        </p>
        <div className="space-y-2">
          <Label htmlFor="token">Token</Label>
          <Input
            id="token"
            name="token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Nova senha</Label>
          <Input id="password" name="password" type="password" required minLength={12} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password_confirmation">Confirmar senha</Label>
          <Input
            id="password_confirmation"
            name="password_confirmation"
            type="password"
            required
            minLength={12}
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Salvando..." : "Atualizar senha"}
        </Button>
      </form>
    </div>
  );
}
