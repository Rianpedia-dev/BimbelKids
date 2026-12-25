import { defineConfig } from "drizzle-kit";

try {
  process.loadEnvFile?.();
} catch {
  // .env may not exist in CI
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://bimbelkids:bimbelkids_dev_password@localhost:5432/bimbelkids",
    ssl: (process.env.DATABASE_URL ?? "").includes("supabase.com")
      ? { rejectUnauthorized: false }
      : undefined,
  },
  strict: true,
  verbose: true,
});
