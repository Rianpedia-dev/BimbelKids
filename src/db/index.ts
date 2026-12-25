import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/db/schema";
import { getEnv } from "@/lib/env";

const globalForDb = globalThis as unknown as {
  __bimbelkidsPool?: Pool;
};

function createPool(): Pool {
  const env = getEnv();
  const isRemote =
    env.DATABASE_URL.includes("supabase.com") ||
    env.DATABASE_URL.includes("supabase.co") ||
    env.DATABASE_URL.includes("sslmode=require");

  return new Pool({
    connectionString: env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ...(isRemote ? { ssl: { rejectUnauthorized: false } } : {}),
  });
}

export const pool = globalForDb.__bimbelkidsPool ?? createPool();
if (process.env.NODE_ENV !== "production") {
  globalForDb.__bimbelkidsPool = pool;
}

export const db = drizzle(pool, { schema });

export type Database = typeof db;
export type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
