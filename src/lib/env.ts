import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://bimbelkids:bimbelkids_dev_password@localhost:5432/bimbelkids"),
  BETTER_AUTH_SECRET: z
    .string()
    .min(16)
    .default("dev-only-better-auth-secret-change-in-production-32chars"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  CRON_SECRET: z.string().min(16).default("dev-only-cron-secret-change-in-production-32chars"),
  KIOSK_TOKEN_PEPPER: z
    .string()
    .min(16)
    .default("dev-only-kiosk-pepper-change-in-production-32chars"),

  S3_ENDPOINT: z.string().default("http://localhost:9000"),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string().default("bimbelkids-private"),
  S3_ACCESS_KEY_ID: z.string().default("minioadmin"),
  S3_SECRET_ACCESS_KEY: z.string().default("minioadmin_password"),
  S3_FORCE_PATH_STYLE: z
    .string()
    .optional()
    .transform((v) => v !== "false"),

  PAYMENT_PROVIDER: z.enum(["mock", "midtrans", "xendit"]).default("mock"),
  PAYMENT_SERVER_KEY: z.string().default("mock-server-key"),
  PAYMENT_WEBHOOK_SECRET: z.string().default("mock-webhook-secret"),

  WA_PROVIDER: z.enum(["mock", "meta_cloud"]).default("mock"),
  WA_API_URL: z.string().default("https://graph.facebook.com/v21.0"),
  WA_API_TOKEN: z.string().default("mock-wa-token"),
  WA_PHONE_NUMBER_ID: z.string().default("mock-phone-id"),
  WA_WEBHOOK_SECRET: z.string().default("mock-wa-webhook-secret"),

  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("BimbelKids OS <no-reply@bimbelkids.id>"),
  SENTRY_DSN: z.string().optional(),
  DEMO_SEED_PASSWORD: z.string().default("Demo1234!"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (!cachedEnv) {
    cachedEnv = serverEnvSchema.parse(process.env);
  }
  return cachedEnv;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}
