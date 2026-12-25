import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { isDatabaseConfigured } from "@/lib/env";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      status: "ok",
      mode: "demo_no_db",
      timestamp: new Date().toISOString(),
    });
  }

  try {
    await db.execute(sql`SELECT 1`);
    return NextResponse.json({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "degraded",
        database: "unreachable",
        error: err instanceof Error ? err.message : "unknown",
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
