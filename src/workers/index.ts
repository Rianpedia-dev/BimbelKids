import { eq } from "drizzle-orm";
import { PgBoss } from "pg-boss";
import { db, pool } from "@/db";
import { jobDlq, notificationLogs } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { getWhatsAppProvider } from "@/lib/providers/whatsapp";

const MAX_RETRIES = 5;

async function processQueuedNotifications() {
  const provider = getWhatsAppProvider();
  const pending = await db
    .select()
    .from(notificationLogs)
    .where(eq(notificationLogs.status, "queued"))
    .limit(20);

  for (const row of pending) {
    try {
      const result = await provider.sendTemplate({
        to: row.recipientTarget,
        templateCode: row.templateCode,
        variables: Object.fromEntries(
          Object.entries((row.payloadJson ?? {}) as Record<string, unknown>).map(([k, v]) => [
            k,
            String(v ?? ""),
          ])
        ),
      });

      await db
        .update(notificationLogs)
        .set({
          status: "sent",
          providerMessageId: result.providerMessageId,
          sentAt: new Date(),
          lastError: null,
        })
        .where(eq(notificationLogs.id, row.id));
    } catch (err) {
      const nextRetry = row.retryCount + 1;
      const errMsg = err instanceof Error ? err.message : "WA_SEND_ERROR";

      if (nextRetry >= MAX_RETRIES) {
        await db.transaction(async (tx) => {
          await tx
            .update(notificationLogs)
            .set({ status: "dead_letter", retryCount: nextRetry, lastError: errMsg })
            .where(eq(notificationLogs.id, row.id));
          await tx.insert(jobDlq).values({
            queueName: "wa-send",
            jobKey: `notif:${row.id}`,
            payloadJson: { notificationLogId: row.id, templateCode: row.templateCode },
            errorMessage: errMsg,
            attempts: nextRetry,
          });
        });
        logger.error({ notificationId: row.id, errMsg }, "Moved notification to DLQ");
      } else {
        await db
          .update(notificationLogs)
          .set({ retryCount: nextRetry, lastError: errMsg })
          .where(eq(notificationLogs.id, row.id));
        logger.warn({ notificationId: row.id, nextRetry, errMsg }, "Notification send failed, will retry");
      }
    }
  }
}

async function main() {
  const env = getEnv();
  const boss = new PgBoss(env.DATABASE_URL);

  boss.on("error", (err: unknown) => {
    logger.error({ err }, "pg-boss error");
  });

  await boss.start();
  await boss.createQueue("wa-outbox-poll");
  await boss.schedule("wa-outbox-poll", "* * * * *"); // setiap 1 menit

  await boss.work("wa-outbox-poll", async () => {
    await processQueuedNotifications();
  });

  // Run immediate drain on startup
  await processQueuedNotifications();
  logger.info("BimbelKids OS worker started (pg-boss + WA outbox)");

  const shutdown = async () => {
    logger.info("Shutting down worker gracefully...");
    await boss.stop({ graceful: true, timeout: 30_000 });
    await pool.end();
    process.exit(0);
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

main().catch((err) => {
  logger.error({ err }, "Worker fatal error");
  process.exit(1);
});
