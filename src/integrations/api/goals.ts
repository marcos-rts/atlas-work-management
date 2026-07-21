import { api } from "./client";

export type Goal = {
  id: string;
  name: string;
  description: string | null;
  unit: string;
  target_value: number;
  current_value: number;
  progress_percent: number;
  period_start: string;
  period_end: string;
  status: string;
  owner_id: string | null;
  owner_name: string | null;
  project_id: string | null;
  project_name: string | null;
  activity_id: string | null;
  activity_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type GoalInput = Omit<
  Goal,
  | "id"
  | "progress_percent"
  | "owner_name"
  | "project_name"
  | "activity_name"
  | "created_at"
  | "updated_at"
>;
type ListResponse = { data: Goal[]; total: number };
export type GoalsDashboard = {
  total: number;
  average_progress: number;
  completed: number;
  in_progress: number;
  overdue: number;
  planned: number;
  by_status: Array<{ status: string; total: number }>;
  by_month: Array<{ month: string; total: number; average_progress: number }>;
};

export async function listGoals() {
  return (await api.get<ListResponse>("/api/goals", { limit: 100, offset: 0 })).data;
}
export async function createGoal(payload: GoalInput) {
  return api.post<{ id: string }>("/api/goals", payload);
}
export async function updateGoal(id: string, payload: GoalInput) {
  return api.patch<{ updated: boolean }>(`/api/goals/${id}`, payload);
}
export async function deleteGoal(id: string) {
  return api.del(`/api/goals/${id}`);
}
export async function getGoalsDashboard() {
  return api.get<GoalsDashboard>("/api/goals/dashboard");
}
