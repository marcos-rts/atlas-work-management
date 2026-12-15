import type { NextFunction, Request, Response } from "express";
import { getPool } from "../db/pool.js";
import { findRolesByUserId, findSessionById, findUserAuthStatus } from "../auth/repository.js";
import { getSessionTokenFromRequest } from "../auth/session.js";
import { verifySessionToken } from "../auth/jwt.js";
import type { AppRole } from "../auth/types.js";

export type AuthenticatedRequest = Request & {
  auth?: {
    userId: string;
    sessionId: string;
    roles: AppRole[];
    email: string;
  };
};

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  let claims: ReturnType<typeof verifySessionToken>;
  try {
    const token = getSessionTokenFromRequest(req);
    if (!token) {
      return res.status(401).json({ error: { message: "Unauthorized", status: 401 } });
    }
    claims = verifySessionToken(token);
  } catch {
    return res.status(401).json({ error: { message: "Unauthorized", status: 401 } });
  }

  try {
    const pool = getPool();
    if (!pool) {
      return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
    }

    const session = await findSessionById(pool, claims.sid);
    if (
      !session ||
      session.user_id !== claims.sub ||
      session.revoked_at ||
      session.expires_at.getTime() < Date.now()
    ) {
      return res.status(401).json({ error: { message: "Session expired", status: 401 } });
    }

    const isActive = await findUserAuthStatus(pool, claims.sub);
    if (isActive !== true) {
      return res.status(401).json({ error: { message: "Session expired", status: 401 } });
    }
    const roles = await findRolesByUserId(pool, claims.sub);

    (req as AuthenticatedRequest).auth = {
      userId: claims.sub,
      sessionId: claims.sid,
      roles,
      email: claims.email,
    };

    next();
  } catch (error) {
    return next(error);
  }
}

export function requireRoles(...allowedRoles: AppRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const auth = (req as AuthenticatedRequest).auth;
    if (!auth) {
      return res.status(401).json({ error: { message: "Unauthorized", status: 401 } });
    }
    if (!auth.roles.some((role) => allowedRoles.includes(role))) {
      return res.status(403).json({ error: { message: "Forbidden", status: 403 } });
    }
    return next();
  };
}
