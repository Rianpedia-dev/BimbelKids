import crypto from "crypto";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { logger } from "@/lib/logger";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code: string;
        message: string;
        fieldErrors?: Record<string, string[]>;
        requestId: string;
      };
    };

export class AppError extends Error {
  constructor(
    public readonly code: string,
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function generateRequestId(): string {
  return `req_${crypto.randomBytes(6).toString("hex")}`;
}

export function mapPgError(error: unknown): AppError | null {
  if (!error || typeof error !== "object") return null;
  const err = error as { code?: string; cause?: { code?: string; detail?: string }; detail?: string };
  const code = err.code ?? err.cause?.code;
  const detail = err.detail ?? err.cause?.detail;

  switch (code) {
    case "23505":
      return new AppError("CONFLICT", 409, "Data duplikat terdeteksi.", detail);
    case "23P01":
      return new AppError(
        "SCHEDULE_CONFLICT",
        409,
        "Jadwal bentrok dengan ruangan atau tentor yang sudah memiliki sesi aktif.",
        detail
      );
    case "23503":
      return new AppError("INVALID_REFERENCE", 400, "Referensi data terkait tidak ditemukan.", detail);
    case "23514":
      return new AppError("CONSTRAINT_VIOLATION", 422, "Data melanggar aturan integritas database.", detail);
    default:
      return null;
  }
}

export function normalizeError(error: unknown, requestId = generateRequestId()) {
  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      code: error.code,
      message: error.message,
      details: error.details ?? null,
      requestId,
    };
  }
  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "form";
      fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
    }
    return {
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "Validasi data gagal. Periksa kembali isian Anda.",
      fieldErrors,
      details: fieldErrors,
      requestId,
    };
  }
  const pgErr = mapPgError(error);
  if (pgErr) {
    return {
      statusCode: pgErr.statusCode,
      code: pgErr.code,
      message: pgErr.message,
      details: pgErr.details ?? null,
      requestId,
    };
  }
  logger.error({ err: error, requestId }, "Unhandled server error");
  return {
    statusCode: 500,
    code: "INTERNAL_ERROR",
    message: "Terjadi kesalahan internal pada server.",
    details: null,
    requestId,
  };
}

export function toErrorResponse(error: unknown, requestId = generateRequestId()) {
  const norm = normalizeError(error, requestId);
  return NextResponse.json(
    {
      error: {
        code: norm.code,
        message: norm.message,
        details: norm.details,
        requestId: norm.requestId,
      },
    },
    { status: norm.statusCode }
  );
}

export function toActionFailure<T = never>(
  error: unknown,
  requestId = generateRequestId()
): ActionResult<T> {
  const norm = normalizeError(error, requestId);
  return {
    ok: false,
    error: {
      code: norm.code,
      message: norm.message,
      fieldErrors: "fieldErrors" in norm ? norm.fieldErrors : undefined,
      requestId: norm.requestId,
    },
  };
}
