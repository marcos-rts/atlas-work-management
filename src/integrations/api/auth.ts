import { api, ApiError } from "./client";

export type AuthUser = {
  id: string;
  email: string;
  full_name: string | null;
  roles?: string[];
};

export type PasswordResetRequestResponse = {
  requested: boolean;
  reset_token?: string;
  reset_url?: string;
};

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
