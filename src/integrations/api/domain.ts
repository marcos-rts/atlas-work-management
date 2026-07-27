import { api } from "./client";

export type Project = {
  id: string;
  name: string;
  description: string | null;
  project_type: string | null;
  parent_id: string | null;
  owner_id: string | null;
  status: string;
  start_date: string | null;
  end_date_planned: string | null;
  end_date_actual: string | null;
  has_github: boolean;
  github_repo_url: string | null;
  github_collaborators: string[] | null;
  tags: string[] | null;
  shared_with: string[] | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type Requester = {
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

export type Activity = {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  activity_type: string | null;
  status: string;
  external_id: string | null;
  demand_code: string | null;
  start_at: string | null;
  due_at: string | null;
  completed_at: string | null;
  estimated_hours: number | null;
  spent_hours: number | null;
  priority: string;
  urgency: string;
  impact: string;
  priority_score: number | null;
  project_id: string | null;
  requester_id: string | null;
  assignee_id: string | null;
  has_github: boolean | null;
  github_repo_url: string | null;
  github_collaborators: string[] | null;
  github_issue_number: string | null;
  github_issue_url: string | null;
  github_pr_number: string | null;
  github_pr_url: string | null;
  tags: string[] | null;
  shared_with: string[] | null;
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

export type OperationalAttentionItem = {
  id: string;
  name: string;
  status: string;
  priority: string;
  urgency: string;
  impact: string;
  priority_score: number;
  due_at: string | null;
  created_at: string;
  days_open: number;
  days_overdue: number;
  attention_score: number;
  reason: string;
  action: string;
  escalation: string;
  severity: "low" | "medium" | "high";
  has_github: boolean;
  project_id: string | null;
  requester_id: string | null;
};

export type ActivityComment = {
  id: string;
  activity_id: string;
  author_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  author_name: string | null;
  author_email: string | null;
};

export type ActivityEvent = {
  id: string;
  activity_id: string;
  actor_id: string | null;
  event_type: string;
  summary: string;
  details: string | null;
  created_at: string;
  actor_name: string | null;
  actor_email: string | null;
};

export type OperationalAttentionSummary = {
  data: OperationalAttentionItem[];
  total: number;
  blocked: number;
  overdue: number;
  due_today: number;
  aging: number;
};

type ListResponse<T> = {
  data: T[];
  total: number;
};

export type DirectoryUser = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url?: string | null;
  area?: string | null;
};

export async function listUsers(search = "") {
  return (await api.get<{ data: DirectoryUser[] }>("/api/auth/users", search ? { search } : {}))
    .data;
}

export type ProjectInput = {
  name: string;
  description?: string | null;
  project_type?: string | null;
  parent_id?: string | null;
  owner_id?: string | null;
  status?: string;
  start_date?: string | null;
  end_date_planned?: string | null;
  end_date_actual?: string | null;
  has_github?: boolean;
  github_repo_url?: string | null;
  github_collaborators?: string[];
  tags?: string[];
  shared_with?: string[];
  notes?: string | null;
};

export type RequesterInput = {
  name: string;
  email?: string | null;
  area?: string | null;
  phone?: string | null;
  notes?: string | null;
};

export type ActivityInput = {
  name: string;
  description?: string | null;
  category?: string | null;
  activity_type?: string | null;
  status?: string;
  external_id?: string | null;
  demand_code?: string | null;
  start_at?: string | null;
  due_at?: string | null;
  completed_at?: string | null;
  estimated_hours?: number | null;
  spent_hours?: number | null;
  priority?: string;
  urgency?: string;
  impact?: string;
  project_id?: string | null;
  requester_id?: string | null;
  assignee_id?: string | null;
  has_github?: boolean;
  github_repo_url?: string | null;
  github_collaborators?: string[];
  github_issue_number?: string | null;
  github_issue_url?: string | null;
  github_pr_number?: string | null;
  github_pr_url?: string | null;
  tags?: string[];
  shared_with?: string[];
  notes?: string | null;
};

export async function getOperationalAttention() {
  return api.get<OperationalAttentionSummary>("/api/activities/attention");
}

export async function listActivityComments(activityId: string) {
  return api.get<{ data: ActivityComment[]; total: number }>(
    `/api/activities/${activityId}/comments`,
  );
}

export async function addActivityComment(activityId: string, content: string) {
  return api.post<{ id: string }>(`/api/activities/${activityId}/comments`, { content });
}

export async function listActivityHistory(activityId: string) {
  return api.get<{ data: ActivityEvent[]; total: number }>(`/api/activities/${activityId}/history`);
}

export async function listProjects() {
  return (await api.get<ListResponse<Project>>("/api/projects", { limit: 100, offset: 0 })).data;
}

export async function createProject(payload: ProjectInput) {
  return api.post<{ id: string }>("/api/projects", payload);
}

export async function updateProject(id: string, payload: ProjectInput) {
  return api.patch<{ updated: boolean }>(`/api/projects/${id}`, payload);
}

export async function deleteProject(id: string) {
  return api.del(`/api/projects/${id}`);
}

export async function listRequesters() {
  return (await api.get<ListResponse<Requester>>("/api/requesters", { limit: 100, offset: 0 }))
    .data;
}

export async function createRequester(payload: RequesterInput) {
  return api.post<{ id: string }>("/api/requesters", payload);
}

export async function updateRequester(id: string, payload: RequesterInput) {
  return api.patch<{ updated: boolean }>(`/api/requesters/${id}`, payload);
}

export async function deleteRequester(id: string) {
  return api.del(`/api/requesters/${id}`);
}

export type ActivityListFilters = {
  status?: string;
  priority?: string;
  search?: string;
  start_from?: string;
  start_to?: string;
  due_from?: string;
  due_to?: string;
};

export async function listActivities(filters: ActivityListFilters = {}) {
  return (
    await api.get<ListResponse<Activity>>("/api/activities", {
      limit: 100,
      offset: 0,
      ...filters,
    })
  ).data;
}

export async function createActivity(payload: ActivityInput) {
  return api.post<{ id: string }>("/api/activities", payload);
}

export async function updateActivity(id: string, payload: ActivityInput) {
  return api.patch<{ updated: boolean }>(`/api/activities/${id}`, payload);
}

export async function deleteActivity(id: string) {
  return api.del(`/api/activities/${id}`);
}

export async function getDashboardSummary() {
  return api.get<DashboardSummary>("/api/dashboard/summary");
}
