import pino from "pino";

const isProd = process.env.NODE_ENV === "production";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (isProd ? "info" : "debug"),
  base: {
    service: process.env.SERVICE_NAME ?? "bimbelkids-web",
  },
  redact: {
    paths: [
      "password",
      "pin",
      "token",
      "authorization",
      "cookie",
      "parent_wa",
      "phone_wa",
      "*.password",
      "*.pin",
      "*.token",
      "*.authorization",
      "*.cookie",
      "*.parentWa",
      "*.phoneWa",
      "*.parent_wa",
      "*.phone_wa",
      "req.headers.cookie",
      "req.headers.authorization",
    ],
    censor: "[REDACTED]",
  },
  ...(isProd
    ? {}
    : {
        formatters: {
          level(label) {
            return { level: label };
          },
        },
      }),
});
