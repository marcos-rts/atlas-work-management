import mysql from "mysql2/promise";
import { env, setDatabaseUrl } from "../config/env.js";

type PoolLike = Pick<mysql.Pool, "query" | "execute" | "getConnection">;

let pool: mysql.Pool | null = null;
let testPoolOverride: PoolLike | null = null;

export function configureDatabase(databaseUrl: string) {
  if (pool) {
    void pool.end();
    pool = null;
  }
  setDatabaseUrl(databaseUrl);
}

export function setPoolOverride(next: PoolLike | null) {
  testPoolOverride = next;
}

export function clearPoolOverride() {
  testPoolOverride = null;
}

export function getPool() {
  if (testPoolOverride) return testPoolOverride as mysql.Pool;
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
