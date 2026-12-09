import { env } from "./env.ts";

/**
 * Object-storage settings for academy documents (consent
 * forms, medical clearances, contracts, safeguarding
 * attachments). Secrets (access keys) are read from the
 * environment by the S3 client, not stored here.
 */
export const storageConfig = {
  provider: "s3" as const,

  bucket: env().AWS_S3_BUCKET,

  region: env().AWS_REGION,

  endpoint: env().AWS_S3_ENDPOINT,

  forcePathStyle:
    env().AWS_S3_FORCE_PATH_STYLE ?? false,

  limits: {
    maxFileSizeBytes: 25 * 1024 * 1024, // 25 MB
    allowedMimeTypes: [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ] as const,
  },

  keyPrefix: "academy/",

  signedUrlTtlSeconds: 900,
} as const;

export type StorageConfig = typeof storageConfig;
