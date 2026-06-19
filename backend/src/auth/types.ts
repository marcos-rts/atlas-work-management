export type AppRole = "admin" | "gestor" | "usuario";

export type AuthUser = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  area: string | null;
  phone: string | null;
  roles: AppRole[];
};

export type SessionClaims = {
  sub: string;
  sid: string;
  email: string;
  roles: AppRole[];
};
