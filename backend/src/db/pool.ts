import mysql from "mysql2/promise";
import { env } from "../config/env.js";

let pool: mysql.Pool | null = null;

export function getPool() {
  if (!env.DATABASE_URL) return null;
  if (!pool) {
    pool = mysql.createPool(env.DATABASE_URL);
  }
  return pool;
}

export async function getDatabaseStatus() {
  const currentPool = getPool();
  if (!currentPool) {
    return { configured: false, reachable: false };
  }

  try {
    await currentPool.query("SELECT 1");
    return { configured: true, reachable: true };
  } catch {
    return { configured: true, reachable: false };
  }
}
