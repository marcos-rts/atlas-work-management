import { api } from "@/integrations/api/client";

export type PersonalNote = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
};

export type GithubConnection = {
  app_configured: boolean;
  connected: boolean;
  login: string | null;
  avatar_url: string | null;
  connected_at: string | null;
};

export type GithubItem = {
  id: number;
  number: number;
  title: string;
  state: "open" | "closed";
  url: string;
  repository: string;
  project_name: string | null;
  author: string | null;
  labels: string[];
  comments: number;
  updated_at: string;
  is_pull_request: boolean;
};

export async function listPersonalNotes(search = "") {
  return api.get<{ data: PersonalNote[] }>("/api/personal/notes", { search });
}

export async function createPersonalNote(input: { title: string; body: string }) {
  return api.post<{ id: string }>("/api/personal/notes", input);
}

export async function updatePersonalNote(id: string, input: { title: string; body: string }) {
  return api.patch<{ updated: boolean }>(`/api/personal/notes/${id}`, input);
}

export async function deletePersonalNote(id: string) {
  return api.del(`/api/personal/notes/${id}`);
}

export async function getGithubConnection() {
  return api.get<GithubConnection>("/api/github/connection");
}

export async function startGithubConnection() {
  return api.post<{ authorization_url: string }>("/api/github/connect", {});
}

export async function disconnectGithub() {
  return api.del("/api/github/connection");
}

export async function listGithubItems(input: {
  kind: "issues" | "pulls";
  scope: "assigned" | "created";
  state: "open" | "closed" | "all";
}) {
  return api.get<{ data: GithubItem[]; total: number; incomplete: boolean }>(
    "/api/github/items",
    input,
  );
}

export async function getGithubAppConfig() {
  return api.get<{
    configured: boolean;
    client_id: string;
    client_secret_configured: boolean;
    redirect_uri: string;
  }>("/api/github/app-config");
}

export async function updateGithubAppConfig(input: {
  client_id: string;
  client_secret?: string;
  redirect_uri: string;
}) {
  return api.put<{ saved: boolean }>("/api/github/app-config", input);
}
