import { api, ApiError } from "./client";

export type AuthUser = {
  id: string;
  email: string;
  full_name: string | null;
  roles?: string[];
};

export type PasswordResetRequestResponse = {
  requested: boolean;
};

export type ManagedUser = {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  roles: string[];
};

export async function getBootstrapStatus() {
  return api.get<{ required: boolean }>("/api/auth/bootstrap-status");
}

export async function createInitialAdmin(input: {
  code: string;
  full_name: string;
  email: string;
  password: string;
}) {
  return api.post<{ user: AuthUser }>("/api/auth/bootstrap-admin", input);
}

export async function listManagedUsers() {
  return api.get<{ data: ManagedUser[] }>("/api/auth/manage-users");
}

export async function createManagedUser(input: {
  full_name: string;
  email: string;
  password: string;
  role: "admin" | "gestor" | "usuario";
}) {
  return api.post<{ id: string }>("/api/auth/manage-users", input);
}

export async function updateManagedUser(
  id: string,
  input: { role?: "admin" | "gestor" | "usuario"; is_active?: boolean },
) {
  return api.patch<{ updated: boolean }>(`/api/auth/manage-users/${id}`, input);
}

export async function getEmailConfig() {
  return api.get<{ configured: boolean; mail_from: string; public_app_url: string }>(
    "/api/auth/email-config",
  );
}

export async function updateEmailConfig(input: {
  resend_api_key: string;
  mail_from: string;
  public_app_url: string;
}) {
  return api.put<{ saved: boolean }>("/api/auth/email-config", input);
}

export async function getCurrentUser() {
  try {
    const response = await api.get<{ user: AuthUser }>("/api/auth/me");
    return response.user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }
    throw error;
  }
}

export async function signIn(input: { email: string; password: string }) {
  const response = await api.post<{ user: AuthUser }>("/api/auth/login", input);
  return response.user;
}

export async function signUp(input: { full_name: string; email: string; password: string }) {
  const response = await api.post<{ user: AuthUser }>("/api/auth/register", input);
  return response.user;
}

export async function requestPasswordReset(input: { email: string }) {
  return api.post<PasswordResetRequestResponse>("/api/auth/password-reset/request", input);
}

export async function confirmPasswordReset(input: { token: string; password: string }) {
  return api.post<void>("/api/auth/password-reset/confirm", input);
}

export async function signOut() {
  try {
    await api.post("/api/auth/logout");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return;
    }
    throw error;
  }
}
