import type { NextFunction, Request, Response } from "express";
import { getPool } from "../db/pool.js";
import { findSessionById } from "../auth/repository.js";
import { getSessionTokenFromRequest } from "../auth/session.js";
import { verifySessionToken } from "../auth/jwt.js";

export type AuthenticatedRequest = Request & {
  auth?: {
    userId: string;
    sessionId: string;
    roles: string[];
    email: string;
  };
};

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const token = getSessionTokenFromRequest(req);
    if (!token) {
      return res.status(401).json({ error: { message: "Unauthorized", status: 401 } });
    }

    const claims = verifySessionToken(token);
    const pool = getPool();
    if (!pool) {
      return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
    }

    const session = await findSessionById(pool, claims.sid);
    if (!session || session.revoked_at || session.expires_at.getTime() < Date.now()) {
      return res.status(401).json({ error: { message: "Session expired", status: 401 } });
    }

    (req as AuthenticatedRequest).auth = {
      userId: claims.sub,
      sessionId: claims.sid,
      roles: claims.roles,
      email: claims.email,
    };

    next();
  } catch {
    res.status(401).json({ error: { message: "Unauthorized", status: 401 } });
  }
}
