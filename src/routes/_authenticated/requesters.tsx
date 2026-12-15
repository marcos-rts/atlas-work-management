import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  listRequesters,
  createRequester,
  updateRequester,
  deleteRequester,
  type Requester,
} from "@/integrations/api/domain";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/confirm-action";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Mail, Phone } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/error-message";

export const Route = createFileRoute("/_authenticated/requesters")({
  head: () => ({ meta: [{ title: "Solicitantes - Atlas" }] }),
  component: RequestersPage,
});

type RequesterFormValues = {
  name: string;
  email: string;
  area: string;
  phone: string;
  notes: string;
};

function RequestersPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Requester | null>(null);

  const { data: requesters = [] } = useQuery({
    queryKey: ["requesters"],
    queryFn: listRequesters,
  });

  const upsert = useMutation({
    mutationFn: async (form: RequesterFormValues) => {
      const payload = {
        ...form,
        email: form.email || null,
        area: form.area || null,
        phone: form.phone || null,
        notes: form.notes || null,
      };
      if (editing) {
        await updateRequester(editing.id, payload);
      } else {
        await createRequester(payload);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["requesters"] });
      setOpen(false);
      setEditing(null);
      toast.success("Salvo");
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      await deleteRequester(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["requesters"] });
      toast.success("Removido");
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Solicitantes</h1>
          <p className="text-sm text-muted-foreground">Base de pessoas que solicitam atividades.</p>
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
              Novo solicitante
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Editar" : "Novo"} solicitante</DialogTitle>
              <DialogDescription>
                {editing
                  ? "Atualize os dados de contato."
                  : "Cadastre a pessoa que solicita as atividades."}
              </DialogDescription>
            </DialogHeader>
            <RequesterForm
              key={editing?.id ?? "new"}
              initial={editing ?? undefined}
              onSubmit={(v) => upsert.mutate(v)}
              loading={upsert.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {requesters.map((r) => (
          <Card key={r.id} className="bg-card">
            <CardContent className="p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-medium">{r.name}</div>
                  {r.area && <div className="text-xs text-muted-foreground">{r.area}</div>}
                </div>
                <div className="flex gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    aria-label={`Editar solicitante ${r.name}`}
                    onClick={() => {
                      setEditing(r);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <ConfirmAction
                    title={`Excluir “${r.name}”?`}
                    description="O solicitante será removido permanentemente. Essa ação não pode ser desfeita."
                    onConfirm={() => del.mutate(r.id)}
                    trigger={
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive"
                        aria-label={`Excluir solicitante ${r.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    }
                  />
                </div>
              </div>
              {r.email && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Mail className="h-3 w-3" />
                  {r.email}
                </div>
              )}
              {r.phone && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Phone className="h-3 w-3" />
                  {r.phone}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        {requesters.length === 0 && (
          <Card className="md:col-span-2 lg:col-span-3">
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              Nenhum solicitante cadastrado.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function RequesterForm({
  initial,
  onSubmit,
  loading,
}: {
  initial?: Requester;
  onSubmit: (v: RequesterFormValues) => void;
  loading: boolean;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    email: initial?.email ?? "",
    area: initial?.area ?? "",
    phone: initial?.phone ?? "",
    notes: initial?.notes ?? "",
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(form);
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label>E-mail</Label>
          <Input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <div>
          <Label>Telefone</Label>
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
      </div>
      <div>
        <Label>Área</Label>
        <Input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
      </div>
      <details className="rounded-md border px-3">
        <summary className="cursor-pointer py-3 text-sm font-medium">Observações</summary>
        <div className="pb-3">
          <Textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            aria-label="Observações"
          />
        </div>
      </details>
      <DialogFooter className="sticky bottom-0 z-10 border-t bg-background/95 pt-3 pb-1 backdrop-blur">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" disabled={loading}>
          Salvar
        </Button>
      </DialogFooter>
    </form>
  );
}
