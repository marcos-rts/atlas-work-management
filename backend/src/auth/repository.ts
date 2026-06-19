import { randomUUID } from "node:crypto";
import type { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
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

export async function findUserByEmail(pool: Pool, email: string) {
  const [rows] = await pool.execute<UserRow[]>(
    "SELECT id, email, password_hash, full_name, avatar_url, area, phone FROM users WHERE email = ? LIMIT 1",
    [email.toLowerCase()],
  );
  return rows[0] ?? null;
}

export async function findUserById(pool: Pool, userId: string) {
  const [rows] = await pool.execute<UserProfileRow[]>(
    "SELECT id, email, full_name, avatar_url, area, phone FROM users WHERE id = ? LIMIT 1",
    [userId],
  );
  return rows[0] ?? null;
}

export async function findRolesByUserId(pool: Pool, userId: string) {
  const [rows] = await pool.execute<RoleRow[]>(
    "SELECT role FROM user_roles WHERE user_id = ? ORDER BY role ASC",
    [userId],
  );
  return rows.map((row) => row.role);
}

export async function findSessionById(pool: Pool, sessionId: string) {
  const [rows] = await pool.execute<SessionRow[]>(
    "SELECT id, user_id, expires_at, revoked_at FROM sessions WHERE id = ? LIMIT 1",
    [sessionId],
  );
  return rows[0] ?? null;
}

export async function createUserWithProfileAndRole(
  pool: Pool,
  input: {
    email: string;
    passwordHash: string;
    fullName: string;
  },
) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const userId = randomUUID();

    await connection.execute<ResultSetHeader>(
      "INSERT INTO users (id, email, password_hash, full_name) VALUES (?, ?, ?, ?)",
      [userId, input.email.toLowerCase(), input.passwordHash, input.fullName],
    );

    await connection.execute<ResultSetHeader>(
      "INSERT INTO profiles (id, full_name) VALUES (?, ?)",
      [userId, input.fullName],
    );

    await connection.execute<ResultSetHeader>(
      "INSERT INTO user_roles (user_id, role) VALUES (?, 'usuario')",
      [userId],
    );

    await connection.commit();
    return userId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function createSession(
  pool: Pool,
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

export async function revokeSession(pool: Pool, sessionId: string) {
  await pool.execute<ResultSetHeader>(
    "UPDATE sessions SET revoked_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND revoked_at IS NULL",
    [sessionId],
  );
}

export async function buildAuthUser(pool: Pool, userId: string): Promise<AuthUser | null> {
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
