import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    toast("A redefinição de senha ainda não foi implementada neste backend.");
    setLoading(false);
    navigate({ to: "/auth" });
  }

  return (
    <div className="min-h-screen grid place-items-center px-4 bg-background">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6"
      >
        <h1 className="font-display text-xl font-semibold">Redefinir senha</h1>
        <p className="text-sm text-muted-foreground">
          Esta etapa ficou como pendência da migração. O fluxo de senha agora depende do backend
          Express.
        </p>
        <div className="space-y-2">
          <Label htmlFor="password">Nova senha</Label>
          <Input
            id="password"
            name="password"
            type="password"
            disabled
            placeholder="Disponível em uma próxima etapa"
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          Voltar para o login
        </Button>
      </form>
    </div>
  );
}
