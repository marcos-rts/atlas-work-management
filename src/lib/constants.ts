export const ACTIVITY_STATUSES = [
  { value: "backlog", label: "Backlog" },
  { value: "planejada", label: "Planejada" },
  { value: "em_desenvolvimento", label: "Em Desenvolvimento" },
  { value: "em_homologacao", label: "Em Homologação" },
  { value: "bloqueada", label: "Bloqueada" },
  { value: "concluida", label: "Concluída" },
  { value: "cancelada", label: "Cancelada" },
] as const;

export const PRIORITIES = [
  { value: "baixa", label: "Baixa" },
  { value: "media", label: "Média" },
  { value: "alta", label: "Alta" },
  { value: "critica", label: "Crítica" },
] as const;

export const IMPACTS = [
  { value: "baixo", label: "Baixo" },
  { value: "medio", label: "Médio" },
  { value: "alto", label: "Alto" },
  { value: "critico", label: "Crítico" },
] as const;

export const PROJECT_STATUSES = [
  { value: "planejado", label: "Planejado" },
  { value: "em_andamento", label: "Em Andamento" },
  { value: "pausado", label: "Pausado" },
  { value: "concluido", label: "Concluído" },
  { value: "cancelado", label: "Cancelado" },
] as const;

export const KANBAN_COLUMNS = [
  "backlog",
  "planejada",
  "em_desenvolvimento",
  "em_homologacao",
  "bloqueada",
  "concluida",
] as const;

export const STATUS_COLORS: Record<string, string> = {
  backlog: "bg-muted text-muted-foreground",
  planejada: "bg-info/15 text-info",
  em_desenvolvimento: "bg-primary/15 text-primary",
  em_homologacao: "bg-warning/15 text-warning",
  bloqueada: "bg-destructive/15 text-destructive",
  concluida: "bg-success/15 text-success",
  cancelada: "bg-muted text-muted-foreground",
};

export const PRIORITY_COLORS: Record<string, string> = {
  baixa: "bg-muted text-muted-foreground",
  media: "bg-info/15 text-info",
  alta: "bg-warning/15 text-warning",
  critica: "bg-destructive/15 text-destructive",
};

export function labelOf<T extends { value: string; label: string }>(arr: readonly T[], v: string) {
  return arr.find((x) => x.value === v)?.label ?? v;
}
