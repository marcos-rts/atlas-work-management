export type ProjectStatus = "planejado" | "em_andamento" | "pausado" | "concluido" | "cancelado";
export type ActivityStatus =
  | "backlog"
  | "planejada"
  | "em_desenvolvimento"
  | "em_homologacao"
  | "bloqueada"
  | "concluida"
  | "cancelada";
export type PriorityLevel = "baixa" | "media" | "alta" | "critica";
export type ImpactLevel = "baixo" | "medio" | "alto" | "critico";

export type ProjectRow = {
  id: string;
  name: string;
  description: string | null;
  project_type: string | null;
  parent_id: string | null;
  owner_id: string | null;
  status: ProjectStatus;
  start_date: string | null;
  end_date_planned: string | null;
  end_date_actual: string | null;
  has_github: number | boolean;
  github_repo_url: string | null;
  github_collaborators: string[] | string | null;
  tags: string[] | string | null;
  shared_with: string[] | string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type RequesterRow = {
  id: string;
  name: string;
  email: string | null;
  area: string | null;
  phone: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type ActivityRow = {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  activity_type: string | null;
  status: ActivityStatus;
  external_id: string | null;
  demand_code: string | null;
  start_at: string | null;
  due_at: string | null;
  completed_at: string | null;
  estimated_hours: string | null;
  spent_hours: string;
  priority: PriorityLevel;
  urgency: PriorityLevel;
  impact: ImpactLevel;
  priority_score: number;
  project_id: string | null;
  requester_id: string | null;
  assignee_id: string | null;
  has_github: number | boolean;
  github_repo_url: string | null;
  github_collaborators: string[] | string | null;
  github_issue_number: string | null;
  github_issue_url: string | null;
  github_pr_number: string | null;
  github_pr_url: string | null;
  tags: string[] | string | null;
  shared_with: string[] | string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type DashboardSummary = {
  activities: {
    total: number;
    abertas: number;
    em_andamento: number;
    concluidas: number;
    atrasadas: number;
  };
  projects: {
    total: number;
    ativos: number;
    concluidos: number;
  };
};
