import { randomUUID } from "node:crypto";
import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import type { AppRole, AuthUser } from "./types.js";

export type UserRow = RowDataPacket & {
  id: string;
  email: string;
  password_hash: string;
  full_name: string | null;
  avatar_url: string | null;
  area: string | null;
  phone: string | null;
};

export type UserProfileRow = RowDataPacket & {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  area: string | null;
  phone: string | null;
};

export type RoleRow = RowDataPacket & {
  role: AppRole;
};

export type SessionRow = RowDataPacket & {
  id: string;
  user_id: string;
  expires_at: Date;
  revoked_at: Date | null;
};

export type PasswordResetRow = RowDataPacket & {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  used_at: Date | null;
};

type DbSession = Pick<Pool | PoolConnection, "execute">;

export async function findUserByEmail(pool: DbSession, email: string) {
  const [rows] = await pool.execute<UserRow[]>(
    "SELECT id, email, password_hash, full_name, avatar_url, area, phone FROM users WHERE email = ? LIMIT 1",
    [email.toLowerCase()],
  );
  return rows[0] ?? null;
}

export async function findUserById(pool: DbSession, userId: string) {
  const [rows] = await pool.execute<UserProfileRow[]>(
    "SELECT id, email, full_name, avatar_url, area, phone FROM users WHERE id = ? LIMIT 1",
    [userId],
  );
  return rows[0] ?? null;
}

export async function countAdministrators(pool: DbSession) {
  const [rows] = await pool.execute<(RowDataPacket & { total: number })[]>(
    "SELECT COUNT(*) AS total FROM user_roles ur JOIN users u ON u.id = ur.user_id WHERE ur.role = 'admin' AND u.is_active = 1",
  );
  return Number(rows[0]?.total ?? 0);
}

export async function countOtherAdministrators(pool: DbSession, excludedUserId: string) {
  const [rows] = await pool.execute<(RowDataPacket & { total: number })[]>(
    "SELECT COUNT(*) AS total FROM user_roles ur JOIN users u ON u.id = ur.user_id WHERE ur.role = 'admin' AND u.is_active = 1 AND u.id <> ?",
    [excludedUserId],
  );
  return Number(rows[0]?.total ?? 0);
}

export async function listManagedUsers(pool: DbSession) {
  const [rows] = await pool.execute<
    (RowDataPacket & {
      id: string;
      email: string;
      full_name: string | null;
      is_active: number | boolean;
      roles: string | null;
    })[]
  >(
    "SELECT u.id, u.email, u.full_name, u.is_active, GROUP_CONCAT(ur.role ORDER BY ur.role) AS roles FROM users u LEFT JOIN user_roles ur ON ur.user_id = u.id GROUP BY u.id ORDER BY u.created_at DESC",
  );
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    is_active: Boolean(row.is_active),
    roles: row.roles ? row.roles.split(",") : [],
  }));
}

export async function replaceUserRole(pool: DbSession, userId: string, role: AppRole) {
  await pool.execute<ResultSetHeader>("DELETE FROM user_roles WHERE user_id = ?", [userId]);
  await pool.execute<ResultSetHeader>("INSERT INTO user_roles (user_id, role) VALUES (?, ?)", [
    userId,
    role,
  ]);
}

export async function setUserActive(pool: DbSession, userId: string, active: boolean) {
  await pool.execute<ResultSetHeader>("UPDATE users SET is_active = ? WHERE id = ?", [
    active ? 1 : 0,
    userId,
  ]);
}

export async function listUsers(pool: DbSession, currentUserId: string, search = "") {
  const term = "%" + search.trim() + "%";
  const [rows] = await pool.execute<UserProfileRow[]>(
    "SELECT id, email, full_name, avatar_url, area, phone FROM users WHERE id <> ? AND is_active = 1 AND (full_name LIKE ? OR email LIKE ?) ORDER BY full_name ASC, email ASC LIMIT 100",
    [currentUserId, term, term],
  );
  return rows;
}

export async function findRolesByUserId(pool: DbSession, userId: string) {
  const [rows] = await pool.execute<RoleRow[]>(
    "SELECT role FROM user_roles WHERE user_id = ? ORDER BY role ASC",
    [userId],
  );
  return rows.map((row) => row.role);
}

export async function findSessionById(pool: DbSession, sessionId: string) {
  const [rows] = await pool.execute<SessionRow[]>(
    "SELECT id, user_id, expires_at, revoked_at FROM sessions WHERE id = ? LIMIT 1",
    [sessionId],
  );
  return rows[0] ?? null;
}

export async function findPasswordResetByTokenHash(pool: DbSession, tokenHash: string) {
  const [rows] = await pool.execute<PasswordResetRow[]>(
    "SELECT id, user_id, token_hash, expires_at, used_at FROM password_resets WHERE token_hash = ? LIMIT 1",
    [tokenHash],
  );
  return rows[0] ?? null;
}

export async function createUserWithProfileAndRole(
  pool: DbSession & {
    beginTransaction(): Promise<void>;
    commit(): Promise<void>;
    rollback(): Promise<void>;
    release(): void;
  },
  input: {
    email: string;
    passwordHash: string;
    fullName: string;
    role?: AppRole;
  },
) {
  const userId = randomUUID();

  await pool.execute<ResultSetHeader>(
    "INSERT INTO users (id, email, password_hash, full_name) VALUES (?, ?, ?, ?)",
    [userId, input.email.toLowerCase(), input.passwordHash, input.fullName],
  );

  await pool.execute<ResultSetHeader>("INSERT INTO profiles (id, full_name) VALUES (?, ?)", [
    userId,
    input.fullName,
  ]);

  await pool.execute<ResultSetHeader>("INSERT INTO user_roles (user_id, role) VALUES (?, ?)", [
    userId,
    input.role ?? "usuario",
  ]);

  return userId;
}

export async function createSession(
  pool: DbSession,
  input: {
    userId: string;
    expiresAt: Date;
  },
) {
  const sessionId = randomUUID();
  await pool.execute<ResultSetHeader>(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)",
    [sessionId, input.userId, input.expiresAt],
  );
  return sessionId;
}

export async function createPasswordReset(
  pool: DbSession,
  input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  },
) {
  const resetId = randomUUID();
  await pool.execute<ResultSetHeader>(
    "INSERT INTO password_resets (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)",
    [resetId, input.userId, input.tokenHash, input.expiresAt],
  );
  return resetId;
}

export async function findUserAuthStatus(pool: DbSession, userId: string) {
  const [rows] = await pool.execute<(RowDataPacket & { is_active: number | boolean })[]>(
    "SELECT is_active FROM users WHERE id = ? LIMIT 1",
    [userId],
  );
  return rows[0] ? Boolean(rows[0].is_active) : null;
}

export async function findPasswordResetByTokenHashForUpdate(pool: DbSession, tokenHash: string) {
  const [rows] = await pool.execute<PasswordResetRow[]>(
    "SELECT id, user_id, token_hash, expires_at, used_at FROM password_resets WHERE token_hash = ? LIMIT 1 FOR UPDATE",
    [tokenHash],
  );
  return rows[0] ?? null;
}

export async function markPasswordResetUsed(pool: DbSession, resetId: string) {
  const [result] = await pool.execute<ResultSetHeader>(
    "UPDATE password_resets SET used_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND used_at IS NULL AND expires_at > CURRENT_TIMESTAMP(3)",
    [resetId],
  );
  return result.affectedRows === 1;
}

export async function invalidatePasswordResets(pool: DbSession, userId: string) {
  await pool.execute<ResultSetHeader>(
    "UPDATE password_resets SET used_at = CURRENT_TIMESTAMP(3) WHERE user_id = ? AND used_at IS NULL",
    [userId],
  );
}

export async function updateUserPasswordById(
  pool: DbSession,
  userId: string,
  passwordHash: string,
) {
  await pool.execute<ResultSetHeader>("UPDATE users SET password_hash = ? WHERE id = ?", [
    passwordHash,
    userId,
  ]);
}

export async function revokeSession(pool: DbSession, sessionId: string) {
  await pool.execute<ResultSetHeader>(
    "UPDATE sessions SET revoked_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND revoked_at IS NULL",
    [sessionId],
  );
}

export async function revokeSessionsByUserId(pool: DbSession, userId: string) {
  await pool.execute<ResultSetHeader>(
    "UPDATE sessions SET revoked_at = CURRENT_TIMESTAMP(3) WHERE user_id = ? AND revoked_at IS NULL",
    [userId],
  );
}

export async function buildAuthUser(pool: DbSession, userId: string): Promise<AuthUser | null> {
  const user = await findUserById(pool, userId);
  if (!user) return null;

  const roles = await findRolesByUserId(pool, userId);
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    avatar_url: user.avatar_url,
    area: user.area,
    phone: user.phone,
    roles,
  };
}
