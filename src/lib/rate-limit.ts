import { sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimitBuckets } from "@/db/schema";
import { AppError } from "@/lib/errors";

/**
 * Rate limiter PostgreSQL-backed (aman untuk deployment multi-instance).
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<void> {
  const now = new Date();
  const nextReset = new Date(now.getTime() + windowSeconds * 1000);

  const [row] = await db
    .insert(rateLimitBuckets)
    .values({ key, count: 1, resetAt: nextReset })
    .onConflictDoUpdate({
      target: rateLimitBuckets.key,
      set: {
        count: sql`CASE WHEN ${rateLimitBuckets.resetAt} < ${now} THEN 1 ELSE ${rateLimitBuckets.count} + 1 END`,
        resetAt: sql`CASE WHEN ${rateLimitBuckets.resetAt} < ${now} THEN ${nextReset} ELSE ${rateLimitBuckets.resetAt} END`,
      },
    })
    .returning();

  if (row && row.count > limit) {
    throw new AppError(
      "RATE_LIMITED",
      429,
      "Terlalu banyak percobaan. Silakan tunggu beberapa saat lalu coba lagi."
    );
  }
}
