import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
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
    const fd = new FormData(e.currentTarget);
    const password = String(fd.get("password") ?? "");
    if (password.length < 6) return toast.error("Senha deve ter ao menos 6 caracteres");
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Senha atualizada");
    navigate({ to: "/dashboard" });
  }

  return (
    <div className="min-h-screen grid place-items-center px-4 bg-background">
      <form onSubmit={onSubmit} className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6">
        <h1 className="font-display text-xl font-semibold">Redefinir senha</h1>
        <div className="space-y-2"><Label htmlFor="password">Nova senha</Label><Input id="password" name="password" type="password" required minLength={6} /></div>
        <Button type="submit" className="w-full" disabled={loading}>Atualizar senha</Button>
      </form>
    </div>
  );
}
