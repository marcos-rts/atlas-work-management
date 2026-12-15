import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { Router } from "express";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { getPool } from "../db/pool.js";
import { env } from "../config/env.js";
import {
  buildAuthUser,
  countAdministrators,
  countOtherAdministrators,
  createPasswordReset,
  createSession,
  createUserWithProfileAndRole,
  findPasswordResetByTokenHashForUpdate,
  findRolesByUserId,
  findUserByEmail,
  findUserAuthStatus,
  listUsers,
  listManagedUsers,
  invalidatePasswordResets,
  markPasswordResetUsed,
  replaceUserRole,
  revokeSession,
  revokeSessionsByUserId,
  updateUserPasswordById,
  setUserActive,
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
import { requireRoles } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rate-limit.js";
import { setCsrfCookie } from "../middleware/csrf.js";
import { sendPasswordResetEmail } from "../auth/email.js";
import { savePrivateConfig } from "../config/store.js";
import type { AppRole } from "../auth/types.js";

export const authRouter = Router();
const registrationGuards = env.NODE_ENV === "test" ? [] : [requireAuth, requireRoles("admin")];

const bootstrapSchema = registerSchema.extend({ code: registerSchema.shape.password });
const managedUserCreateSchema = registerSchema.extend({
  role: z.enum(["admin", "gestor", "usuario"]).default("usuario"),
});
const managedUserUpdateSchema = z
  .object({
    role: z.enum(["admin", "gestor", "usuario"]).optional(),
    is_active: z.boolean().optional(),
  })
  .refine((input) => input.role !== undefined || input.is_active !== undefined);
const emailConfigSchema = z.object({
  resend_api_key: z.string().trim().min(10).max(255),
  mail_from: z.string().trim().min(3).max(255),
  public_app_url: z.string().url().max(500),
});
let bootstrapCode: string | null = randomBytes(32).toString("hex");
const dummyPasswordHash = hashPassword(randomBytes(32).toString("hex"));

export async function getBootstrapCodeForStartup() {
  const pool = getPool();
  if (!pool || (await countAdministrators(pool)) > 0) {
    bootstrapCode = null;
    return null;
  }
  return bootstrapCode;
}

authRouter.get("/bootstrap-status", async (_req, res, next) => {
  try {
    const pool = getPool();
    if (!pool)
      return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
    return res.json({ required: (await countAdministrators(pool)) === 0 });
  } catch (error) {
    return next(error);
  }
});

authRouter.post(
  "/bootstrap-admin",
  rateLimit({ key: "bootstrap", limit: 5, windowMs: 15 * 60_000 }),
  async (req, res, next) => {
    let connection:
      | Awaited<ReturnType<NonNullable<ReturnType<typeof getPool>>["getConnection"]>>
      | undefined;
    let lockAcquired = false;
    try {
      const payload = bootstrapSchema.parse(req.body);
      const pool = getPool();
      if (!pool)
        return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
      if (
        !bootstrapCode ||
        payload.code.length !== bootstrapCode.length ||
        !timingSafeEqual(Buffer.from(payload.code), Buffer.from(bootstrapCode))
      ) {
        return res.status(403).json({ error: { message: "Invalid bootstrap code", status: 403 } });
      }

      connection = await pool.getConnection();
      const [lockRows] = await connection.query<(RowDataPacket & { acquired: number | null })[]>(
        "SELECT GET_LOCK('atlas:admin-bootstrap', 5) AS acquired",
      );
      lockAcquired = lockRows[0]?.acquired === 1;
      if (!lockAcquired)
        return res
          .status(503)
          .json({ error: { message: "Administrator bootstrap is busy", status: 503 } });
      if ((await countAdministrators(connection)) > 0) {
        bootstrapCode = null;
        return res
          .status(409)
          .json({ error: { message: "Administrator already exists", status: 409 } });
      }

      const passwordHash = await hashPassword(payload.password);
      await connection.beginTransaction();
      const userId = await createUserWithProfileAndRole(connection, {
        email: payload.email,
        passwordHash,
        fullName: payload.full_name,
        role: "admin",
      });
      await connection.commit();
      bootstrapCode = null;
      setCsrfCookie(res);
      return res.status(201).json({ user: await buildAuthUser(pool, userId) });
    } catch (error) {
      if (connection) await connection.rollback().catch(() => undefined);
      return next(error);
    } finally {
      if (connection && lockAcquired) {
        await connection
          .query("SELECT RELEASE_LOCK('atlas:admin-bootstrap')")
          .catch(() => undefined);
      }
      connection?.release();
    }
  },
);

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

authRouter.get("/manage-users", requireAuth, requireRoles("admin"), async (_req, res) => {
  const pool = getPool();
  if (!pool)
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  return res.json({ data: await listManagedUsers(pool) });
});

authRouter.get("/email-config", requireAuth, requireRoles("admin"), (_req, res) => {
  return res.json({
    configured: Boolean(env.RESEND_API_KEY && env.MAIL_FROM && env.PUBLIC_APP_URL),
    mail_from: env.MAIL_FROM ?? "",
    public_app_url: env.PUBLIC_APP_URL ?? "",
  });
});

authRouter.put("/email-config", requireAuth, requireRoles("admin"), async (req, res, next) => {
  try {
    const config = emailConfigSchema.parse(req.body);
    const publicUrl = new URL(config.public_app_url);
    if (env.NODE_ENV === "production" && publicUrl.protocol !== "https:") {
      return res
        .status(400)
        .json({ error: { message: "HTTPS is required in production", status: 400 } });
    }
    await savePrivateConfig({
      RESEND_API_KEY: config.resend_api_key,
      MAIL_FROM: config.mail_from,
      PUBLIC_APP_URL: publicUrl.origin,
    });
    return res.json({ saved: true });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/manage-users", requireAuth, requireRoles("admin"), async (req, res, next) => {
  const pool = getPool();
  if (!pool)
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  let connection: PoolConnection | undefined;
  try {
    const payload = managedUserCreateSchema.parse(req.body);
    if (await findUserByEmail(pool, payload.email)) {
      return res.status(409).json({ error: { message: "E-mail already registered", status: 409 } });
    }
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const userId = await createUserWithProfileAndRole(connection, {
      email: payload.email,
      passwordHash: await hashPassword(payload.password),
      fullName: payload.full_name,
      role: payload.role as AppRole,
    });
    await connection.commit();
    return res.status(201).json({ id: userId });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => undefined);
    return next(error);
  } finally {
    connection?.release();
  }
});

authRouter.patch(
  "/manage-users/:id",
  requireAuth,
  requireRoles("admin"),
  async (req, res, next) => {
    const pool = getPool();
    if (!pool)
      return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
    let connection: PoolConnection | undefined;
    let lockAcquired = false;
    try {
      const payload = managedUserUpdateSchema.parse(req.body);
      const userId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const target = await buildAuthUser(pool, userId);
      if (!target)
        return res.status(404).json({ error: { message: "User not found", status: 404 } });
      const nextRole = payload.role ?? target.roles[0] ?? "usuario";
      const currentActive = (await findUserAuthStatus(pool, userId)) === true;
      const nextActive = payload.is_active ?? currentActive;

      connection = await pool.getConnection();
      const [lockRows] = await connection.query<(RowDataPacket & { acquired: number | null })[]>(
        "SELECT GET_LOCK('atlas:admin-bootstrap', 5) AS acquired",
      );
      lockAcquired = lockRows[0]?.acquired === 1;
      if (!lockAcquired)
        return res
          .status(503)
          .json({ error: { message: "Administrator management is busy", status: 503 } });
      if (
        currentActive &&
        target.roles.includes("admin") &&
        (!nextActive || nextRole !== "admin") &&
        (await countOtherAdministrators(pool, userId)) === 0
      ) {
        return res.status(409).json({
          error: {
            message: "The last active administrator cannot be removed or demoted",
            status: 409,
          },
        });
      }

      await connection.beginTransaction();
      if (payload.role) await replaceUserRole(connection, userId, payload.role as AppRole);
      if (payload.is_active !== undefined)
        await setUserActive(connection, userId, payload.is_active);
      if (!nextActive || payload.role) await revokeSessionsByUserId(connection, userId);
      await connection.commit();
      return res.json({ updated: true });
    } catch (error) {
      if (connection) await connection.rollback().catch(() => undefined);
      return next(error);
    } finally {
      if (connection && lockAcquired) {
        await connection
          .query("SELECT RELEASE_LOCK('atlas:admin-bootstrap')")
          .catch(() => undefined);
      }
      connection?.release();
    }
  },
);

function sha256Hex(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function buildResetUrl(token: string) {
  const baseUrl = env.PUBLIC_APP_URL ?? env.ALLOWED_ORIGINS[0] ?? "http://localhost:5173";
  const url = new URL("/reset-password", baseUrl);
  url.hash = new URLSearchParams({ token }).toString();
  return url.toString();
}

authRouter.post(
  "/register",
  ...registrationGuards,
  rateLimit({ key: "register", limit: 10, windowMs: 15 * 60_000 }),
  async (req, res, next) => {
    try {
      const payload = registerSchema.parse(req.body);
      const pool = getPool();
      if (!pool) {
        return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
      }

      const existing = await findUserByEmail(pool, payload.email);
      if (existing) {
        return res
          .status(409)
          .json({ error: { message: "E-mail already registered", status: 409 } });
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

        let token: string | undefined;
        if (env.NODE_ENV === "test") {
          const roles = await findRolesByUserId(connection, userId);
          const sessionId = await createSession(connection, {
            userId,
            expiresAt: new Date(Date.now() + getTokenTtlSeconds() * 1000),
          });
          token = signSessionToken(
            buildSessionClaims({ userId, sessionId, email: payload.email, roles }),
          );
        }

        await connection.commit();
        if (token) {
          res.cookie(env.SESSION_COOKIE_NAME, token, getSessionCookieOptions());
          setCsrfCookie(res);
        }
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
  },
);

authRouter.post(
  "/login",
  rateLimit({ key: "login", limit: 10, windowMs: 15 * 60_000 }),
  async (req, res, next) => {
    try {
      const payload = loginSchema.parse(req.body);
      const pool = getPool();
      if (!pool) {
        return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
      }

      const user = await findUserByEmail(pool, payload.email);
      const valid = await comparePassword(
        payload.password,
        user?.password_hash ?? (await dummyPasswordHash),
      );
      if (!user || (await findUserAuthStatus(pool, user.id)) !== true || !valid) {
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
      setCsrfCookie(res);
      return res.json({ user: await buildAuthUser(pool, user.id) });
    } catch (error) {
      next(error);
    }
  },
);

authRouter.post(
  "/password-reset/request",
  rateLimit({
    key: "password-reset-request",
    limit: 3,
    windowMs: 60 * 60_000,
    identityKey: (req) =>
      typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : undefined,
  }),
  async (req, res, next) => {
    try {
      const payload = requestPasswordResetSchema.parse(req.body);
      const pool = getPool();
      if (!pool) {
        return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
      }

      const user = await findUserByEmail(pool, payload.email);
      if (user && (await findUserAuthStatus(pool, user.id)) === true) {
        const token = randomBytes(32).toString("hex");
        const tokenHash = sha256Hex(token);
        const expiresAt = new Date(Date.now() + 30 * 60_000);
        const connection = await pool.getConnection();
        try {
          await connection.beginTransaction();
          await invalidatePasswordResets(connection, user.id);
          await createPasswordReset(connection, { userId: user.id, tokenHash, expiresAt });
          await connection.commit();
        } catch (error) {
          await connection.rollback();
          throw error;
        } finally {
          connection.release();
        }

        try {
          await sendPasswordResetEmail(user.email, buildResetUrl(token));
        } catch (error) {
          console.error("[atlas-api] password reset email delivery failed", error);
        }
      }

      return res.status(202).json({ requested: true });
    } catch (error) {
      next(error);
    }
  },
);

authRouter.post(
  "/password-reset/confirm",
  rateLimit({ key: "password-reset-confirm", limit: 10, windowMs: 60 * 60_000 }),
  async (req, res, next) => {
    try {
      const payload = confirmPasswordResetSchema.parse(req.body);
      const pool = getPool();
      if (!pool) {
        return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
      }

      const tokenHash = sha256Hex(payload.token);
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        const reset = await findPasswordResetByTokenHashForUpdate(connection, tokenHash);
        if (!reset || reset.used_at || reset.expires_at.getTime() < Date.now()) {
          await connection.rollback();
          return res
            .status(400)
            .json({ error: { message: "Invalid or expired reset token", status: 400 } });
        }
        const consumed = await markPasswordResetUsed(connection, reset.id);
        if (!consumed) {
          await connection.rollback();
          return res
            .status(400)
            .json({ error: { message: "Invalid or expired reset token", status: 400 } });
        }
        const passwordHash = await hashPassword(payload.password);
        await updateUserPasswordById(connection, reset.user_id, passwordHash);
        await revokeSessionsByUserId(connection, reset.user_id);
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
  },
);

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
  res.clearCookie("atlas_csrf", { ...getSessionCookieOptions(), httpOnly: false });
  return res.status(204).send();
});
