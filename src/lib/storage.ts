import crypto from "crypto";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

const ALLOWED_MIME_EXT: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_BYTES_GENERAL = 10 * 1024 * 1024; // 10 MB
const MAX_BYTES_AVATAR = 5 * 1024 * 1024; // 5 MB

let cachedS3: S3Client | null = null;

function getS3Client(): S3Client {
  if (!cachedS3) {
    const env = getEnv();
    cachedS3 = new S3Client({
      endpoint: env.S3_ENDPOINT,
      region: env.S3_REGION,
      forcePathStyle: env.S3_FORCE_PATH_STYLE,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY,
      },
    });
  }
  return cachedS3;
}

export async function createPresignedUpload(input: {
  branchId: string;
  purpose: "lkpd" | "submission" | "payment_proof" | "avatar";
  mimeType: string;
  sizeBytes: number;
}) {
  const ext = ALLOWED_MIME_EXT[input.mimeType];
  if (!ext) {
    throw new AppError("INVALID_FILE_TYPE", 400, "Format file hanya mendukung PDF, JPG, PNG, atau WebP.");
  }
  const maxBytes = input.purpose === "avatar" ? MAX_BYTES_AVATAR : MAX_BYTES_GENERAL;
  if (input.sizeBytes <= 0 || input.sizeBytes > maxBytes) {
    throw new AppError(
      "FILE_TOO_LARGE",
      400,
      `Ukuran file maksimal ${Math.round(maxBytes / (1024 * 1024))} MB.`
    );
  }

  const key = `tenants/${input.branchId}/${input.purpose}/${crypto.randomUUID()}.${ext}`;
  const env = getEnv();
  const command = new PutObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: key,
    ContentType: input.mimeType,
    ContentLength: input.sizeBytes,
  });
  const uploadUrl = await getSignedUrl(getS3Client(), command, { expiresIn: 300 });
  return { key, uploadUrl, expiresIn: 300 };
}

export async function createPresignedDownload(key: string): Promise<string> {
  const env = getEnv();
  const command = new GetObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: key,
  });
  return getSignedUrl(getS3Client(), command, { expiresIn: 300 });
}

export async function uploadServerBuffer(
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const env = getEnv();
  await getS3Client().send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })
  );
  return key;
}
