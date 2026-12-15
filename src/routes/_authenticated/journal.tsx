import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowRight, NotebookPen, Plus, Search, Trash2 } from "lucide-react";
import { createActivity } from "@/integrations/api/domain";
import {
  createPersonalNote,
  deletePersonalNote,
  listPersonalNotes,
  updatePersonalNote,
  type PersonalNote,
} from "@/integrations/api/personal";
import { ConfirmAction } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/error-message";

export const Route = createFileRoute("/_authenticated/journal")({
  head: () => ({ meta: [{ title: "Diário pessoal - Atlas" }] }),
  component: JournalPage,
});

function JournalPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PersonalNote | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["personal-notes", search],
    queryFn: () => listPersonalNotes(search),
  });
  const notes = data?.data ?? [];

  const save = useMutation({
    mutationFn: async (value: { title: string; body: string }) => {
      if (editing) {
        await updatePersonalNote(editing.id, value);
        return;
      }
      await createPersonalNote(value);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["personal-notes"] });
      setOpen(false);
      setEditing(null);
      toast.success(editing ? "Nota atualizada." : "Nota salva no seu diário.");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: deletePersonalNote,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["personal-notes"] });
      toast.success("Nota apagada.");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const promote = useMutation({
    mutationFn: async (note: PersonalNote) => {
      const name = (note.title || note.body.split("\n")[0]).trim().slice(0, 255);
      await createActivity({ name: name || "Nova atividade", description: note.body });
    },
    onSuccess: () => {
      toast.success("Atividade criada. As permissões normais do Atlas se aplicam a ela.");
      void navigate({ to: "/activities" });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Diário pessoal</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Anote uma ideia ou lembrete sem abrir uma atividade.
          </p>
        </div>
        <Dialog
          open={open}
          onOpenChange={(value) => {
            setOpen(value);
            if (!value) setEditing(null);
          }}
        >
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Nova nota
          </Button>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Editar nota" : "Nova nota"}</DialogTitle>
              <DialogDescription>
                Esta nota é privada e só aparece para sua conta.
              </DialogDescription>
            </DialogHeader>
            <JournalNoteForm
              key={editing?.id ?? "new"}
              initial={editing}
              loading={save.isPending}
              onSubmit={(value) => save.mutate(value)}
            />
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <NotebookPen className="h-4 w-4 text-primary" />
            Suas notas
          </CardTitle>
          <CardDescription>
            Privadas para sua conta. Não são compartilhadas com outros usuários.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              aria-label="Buscar nas minhas notas"
              className="pl-9"
              placeholder="Buscar nas minhas notas..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          {isLoading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Carregando suas notas…</p>
          ) : notes.length === 0 ? (
            <div className="rounded-lg border border-dashed px-4 py-12 text-center">
              <p className="font-medium">
                {search ? "Nenhuma nota encontrada" : "Seu diário está vazio"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {search
                  ? "Tente outro termo."
                  : "Guarde uma ideia aqui e organize em atividade depois, se quiser."}
              </p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {notes.map((note) => (
                <Card key={note.id} className="bg-background/60">
                  <CardContent className="space-y-3 p-4">
                    <div>
                      <h2 className="font-medium">{note.title || "Nota sem título"}</h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Atualizada em {new Date(note.updated_at).toLocaleString()}
                      </p>
                    </div>
                    <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground line-clamp-5">
                      {note.body}
                    </p>
                    <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
                      <ConfirmAction
                        title="Criar uma atividade com esta nota?"
                        description="O título e o texto serão copiados para uma atividade. Atividades seguem as permissões do Atlas e podem ser vistas por pessoas com acesso a elas. A nota privada continuará no seu diário."
                        onConfirm={() => promote.mutate(note)}
                        confirmLabel="Criar atividade"
                        intent="default"
                        trigger={
                          <Button size="sm" variant="outline" disabled={promote.isPending}>
                            <ArrowRight className="mr-1 h-3.5 w-3.5" />
                            Virar atividade
                          </Button>
                        }
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditing(note);
                          setOpen(true);
                        }}
                      >
                        Editar
                      </Button>
                      <ConfirmAction
                        title="Apagar esta nota?"
                        description="Ela será apagada somente do seu diário pessoal."
                        onConfirm={() => remove.mutate(note.id)}
                        trigger={
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Apagar nota ${note.title || "sem título"}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        }
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function JournalNoteForm({
  initial,
  loading,
  onSubmit,
}: {
  initial: PersonalNote | null;
  loading: boolean;
  onSubmit: (value: { title: string; body: string }) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (body.trim()) onSubmit({ title: title.trim(), body: body.trim() });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="journal-title">Título (opcional)</Label>
        <Input
          id="journal-title"
          maxLength={255}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Ex.: ideia para o próximo ciclo"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="journal-body">Anotação</Label>
        <Textarea
          id="journal-body"
          autoFocus={!initial}
          required
          maxLength={5_000}
          rows={8}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Escreva livremente..."
        />
      </div>
      <DialogFooter className="sticky bottom-0 z-10 border-t bg-background/95 pt-3 pb-1 backdrop-blur">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" disabled={loading || !body.trim()}>
          {loading ? "Salvando…" : initial ? "Salvar nota" : "Guardar nota"}
        </Button>
      </DialogFooter>
    </form>
  );
}
