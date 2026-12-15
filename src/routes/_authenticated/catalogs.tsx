import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import {
  createCatalog,
  deleteCatalog,
  listCatalog,
  updateCatalog,
  type CatalogItem,
  type CatalogKind,
} from "@/integrations/api/catalogs";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/confirm-action";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/error-message";

export const Route = createFileRoute("/_authenticated/catalogs")({
  head: () => ({ meta: [{ title: "Categorias e tipos - Atlas" }] }),
  component: CatalogsPage,
});

function CatalogsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Categorias e tipos</h1>
        <p className="text-sm text-muted-foreground">
          Gerencie os valores usados para classificar atividades.
        </p>
      </div>
      <Tabs defaultValue="categories">
        <TabsList>
          <TabsTrigger value="categories">Categorias</TabsTrigger>
          <TabsTrigger value="types">Tipos</TabsTrigger>
        </TabsList>
        <TabsContent value="categories">
          <CatalogPanel kind="categories" title="Categoria" />
        </TabsContent>
        <TabsContent value="types">
          <CatalogPanel kind="types" title="Tipo" />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CatalogPanel({ kind, title }: { kind: CatalogKind; title: string }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CatalogItem | null>(null);
  const { data: items = [], isLoading } = useQuery({
    queryKey: ["catalog", kind],
    queryFn: () => listCatalog(kind),
  });
  const save = useMutation({
    mutationFn: async (payload: { name: string; description: string | null }) => {
      if (editing) await updateCatalog(kind, editing.id, payload);
      else await createCatalog(kind, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["catalog", kind] });
      setOpen(false);
      setEditing(null);
      toast.success(`${title} salva`);
    },
    onError: (e: unknown) => toast.error(getErrorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteCatalog(kind, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["catalog", kind] });
      toast.success(`${title} removido`);
    },
    onError: (e: unknown) => toast.error(getErrorMessage(e)),
  });
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <BookOpen className="h-4 w-4" />
          {title}s cadastrados
        </CardTitle>
        <Dialog
          open={open}
          onOpenChange={(value) => {
            setOpen(value);
            if (!value) setEditing(null);
          }}
        >
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-1.5 h-4 w-4" />
              Novo {title.toLowerCase()}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editing ? `Editar ${title.toLowerCase()}` : `Nova ${title.toLowerCase()}`}
              </DialogTitle>
              <DialogDescription>
                Cadastre um nome claro para facilitar a classificação das atividades.
              </DialogDescription>
            </DialogHeader>
            <CatalogForm
              key={editing?.id ?? "new"}
              initial={editing}
              onSubmit={(payload) => save.mutate(payload)}
              loading={save.isPending}
            />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Nenhum item cadastrado.</p>
        ) : (
          <div className="divide-y divide-border">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <div className="font-medium">{item.name}</div>
                  {item.description && (
                    <div className="text-xs text-muted-foreground">{item.description}</div>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    aria-label={`Editar ${title.toLowerCase()} ${item.name}`}
                    onClick={() => {
                      setEditing(item);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <ConfirmAction
                    title={`Excluir “${item.name}”?`}
                    description={`Este item de ${title.toLowerCase()} será removido permanentemente. Essa ação não pode ser desfeita.`}
                    onConfirm={() => remove.mutate(item.id)}
                    trigger={
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive"
                        aria-label={`Excluir ${title.toLowerCase()} ${item.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CatalogForm({
  initial,
  onSubmit,
  loading,
}: {
  initial: CatalogItem | null;
  onSubmit: (payload: { name: string; description: string | null }) => void;
  loading: boolean;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ name, description: description || null });
      }}
    >
      <div>
        <Label>Nome*</Label>
        <Input required value={name} onChange={(event) => setName(event.target.value)} />
      </div>
      <div>
        <Label>Descrição</Label>
        <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
      </div>
      <div className="sticky bottom-0 z-10 flex justify-end gap-2 border-t bg-background/95 pt-3 pb-1 backdrop-blur">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" disabled={loading}>
          {loading ? "Salvando..." : "Salvar"}
        </Button>
      </div>
    </form>
  );
}
