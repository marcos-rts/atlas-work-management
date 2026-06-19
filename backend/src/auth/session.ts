import type { Request } from "express";
import { env } from "../config/env.js";
import type { AppRole, SessionClaims } from "./types.js";

const ONE_DAY_SECONDS = 60 * 60 * 24;

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };
}

export function getSessionTokenFromRequest(req: Request) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) return authHeader.slice(7);
  const cookieToken = req.cookies?.[env.SESSION_COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.length > 0) return cookieToken;
  return null;
}

export function getTokenTtlSeconds() {
  const ttl = env.ACCESS_TOKEN_TTL;
  if (ttl.endsWith("d")) {
    return Number(ttl.slice(0, -1)) * ONE_DAY_SECONDS;
  }
  if (ttl.endsWith("h")) {
    return Number(ttl.slice(0, -1)) * 60 * 60;
  }
  if (ttl.endsWith("m")) {
    return Number(ttl.slice(0, -1)) * 60;
  }
  return ONE_DAY_SECONDS * 7;
}

export function buildSessionClaims(input: {
  userId: string;
  sessionId: string;
  email: string;
  roles: AppRole[];
}): SessionClaims {
  return {
    sub: input.userId,
    sid: input.sessionId,
    email: input.email,
    roles: input.roles,
  };
}
