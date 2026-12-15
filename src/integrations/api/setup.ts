import { api } from "./client";

export type SetupStatus = { required: boolean };

export async function getSetupStatus() {
  return api.get<SetupStatus>("/api/setup/status");
}

export async function saveDatabaseConfig(input: {
  token: string;
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}) {
  return api.post<{ saved: boolean; database: string; schemaReady: boolean }>(
    "/api/setup/database",
    input,
  );
}
