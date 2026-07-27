import { createHash, randomBytes } from "node:crypto";
import { Router } from "express";
import { getPool } from "../db/pool.js";
import { env } from "../config/env.js";
import {
  buildAuthUser,
  createPasswordReset,
  createSession,
  createUserWithProfileAndRole,
  findPasswordResetByTokenHash,
  findRolesByUserId,
  findUserByEmail,
  listUsers,
  markPasswordResetUsed,
  revokeSession,
  revokeSessionsByUserId,
  updateUserPasswordById,
} from "../auth/repository.js";
import {
  confirmPasswordResetSchema,
  loginSchema,
  registerSchema,
  requestPasswordResetSchema,
} from "../auth/schema.js";
import { comparePassword, hashPassword } from "../auth/password.js";
import {
  buildSessionClaims,
  getSessionCookieOptions,
  getTokenTtlSeconds,
} from "../auth/session.js";
import { signSessionToken } from "../auth/jwt.js";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.js";

export const authRouter = Router();

authRouter.get("/users", requireAuth, async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }
  const auth = (req as AuthenticatedRequest).auth;
  if (!auth) return res.status(401).json({ error: { message: "Unauthorized", status: 401 } });
  const search = typeof req.query.search === "string" ? req.query.search : "";
  const users = await listUsers(pool, auth.userId, search);
  return res.json({ data: users });
});

function sha256Hex(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function buildResetUrl(token: string) {
  const baseUrl = env.ALLOWED_ORIGINS[0] ?? "http://localhost:5173";
  const url = new URL("/reset-password", baseUrl);
  url.searchParams.set("token", token);
  return url.toString();
}

authRouter.post("/register", async (req, res, next) => {
  try {
    const payload = registerSchema.parse(req.body);
    const pool = getPool();
    if (!pool) {
      return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
    }

    const existing = await findUserByEmail(pool, payload.email);
    if (existing) {
      return res.status(409).json({ error: { message: "E-mail already registered", status: 409 } });
    }

    const passwordHash = await hashPassword(payload.password);
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const userId = await createUserWithProfileAndRole(connection, {
        email: payload.email,
        passwordHash,
        fullName: payload.full_name,
      });

      const roles = await findRolesByUserId(connection, userId);
      const sessionId = await createSession(connection, {
        userId,
        expiresAt: new Date(Date.now() + getTokenTtlSeconds() * 1000),
      });

      const token = signSessionToken(
        buildSessionClaims({
          userId,
          sessionId,
          email: payload.email,
          roles,
        }),
      );

      await connection.commit();
      res.cookie(env.SESSION_COOKIE_NAME, token, getSessionCookieOptions());
      return res.status(201).json({ user: await buildAuthUser(pool, userId) });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    next(error);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const payload = loginSchema.parse(req.body);
    const pool = getPool();
    if (!pool) {
      return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
    }

    const user = await findUserByEmail(pool, payload.email);
    if (!user) {
      return res.status(401).json({ error: { message: "Invalid credentials", status: 401 } });
    }

    const valid = await comparePassword(payload.password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: { message: "Invalid credentials", status: 401 } });
    }

    const roles = await findRolesByUserId(pool, user.id);
    const sessionId = await createSession(pool, {
      userId: user.id,
      expiresAt: new Date(Date.now() + getTokenTtlSeconds() * 1000),
    });

    const token = signSessionToken(
      buildSessionClaims({
        userId: user.id,
        sessionId,
        email: user.email,
        roles,
      }),
    );

    res.cookie(env.SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return res.json({ user: await buildAuthUser(pool, user.id) });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/password-reset/request", async (req, res, next) => {
  try {
    const payload = requestPasswordResetSchema.parse(req.body);
    const pool = getPool();
    if (!pool) {
      return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
    }

    const user = await findUserByEmail(pool, payload.email);
    if (!user) {
      return res.status(202).json({ requested: true });
    }

    const token = randomBytes(24).toString("hex");
    const tokenHash = sha256Hex(token);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24);
    await createPasswordReset(pool, { userId: user.id, tokenHash, expiresAt });

    return res.status(202).json({
      requested: true,
      reset_token: process.env.NODE_ENV === "production" ? undefined : token,
      reset_url: process.env.NODE_ENV === "production" ? undefined : buildResetUrl(token),
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/password-reset/confirm", async (req, res, next) => {
  try {
    const payload = confirmPasswordResetSchema.parse(req.body);
    const pool = getPool();
    if (!pool) {
      return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
    }

    const tokenHash = sha256Hex(payload.token);
    const reset = await findPasswordResetByTokenHash(pool, tokenHash);
    if (!reset || reset.used_at || reset.expires_at.getTime() < Date.now()) {
      return res
        .status(400)
        .json({ error: { message: "Invalid or expired reset token", status: 400 } });
    }

    const passwordHash = await hashPassword(payload.password);
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await updateUserPasswordById(connection, reset.user_id, passwordHash);
      await revokeSessionsByUserId(connection, reset.user_id);
      await markPasswordResetUsed(connection, reset.id);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    return res.status(204).send();
  } catch (error) {
    next(error);
  }
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const auth = (req as AuthenticatedRequest).auth;
  if (!auth) {
    return res.status(401).json({ error: { message: "Unauthorized", status: 401 } });
  }

  const user = await buildAuthUser(pool, auth.userId);
  if (!user) {
    return res.status(404).json({ error: { message: "User not found", status: 404 } });
  }

  return res.json({ user });
});

authRouter.post("/logout", requireAuth, async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const auth = (req as AuthenticatedRequest).auth;
  if (auth) {
    await revokeSession(pool, auth.sessionId);
  }
  res.clearCookie(env.SESSION_COOKIE_NAME, getSessionCookieOptions());
  return res.status(204).send();
});
