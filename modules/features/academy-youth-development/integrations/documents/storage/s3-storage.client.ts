import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

import type { HealthCheckResult } from "../../common/provider-port.ts";

import {
  getSignedUrl,
} from "@aws-sdk/s3-request-presigner";

export class S3StorageClient {
  private readonly client: S3Client;

  constructor(
    private readonly config: {
      bucket: string;
      region: string;
      endpoint?: string;
      forcePathStyle?: boolean;
      accessKeyId?: string;
      secretAccessKey?: string;
      sessionToken?: string;
    },
  ) {
    if (!config.bucket || !config.region) {
      throw new Error(
        "S3 bucket and region are required",
      );
    }

    if (
      Boolean(config.accessKeyId) !==
      Boolean(config.secretAccessKey)
    ) {
      throw new Error(
        "AWS accessKeyId and secretAccessKey must be supplied together",
      );
    }

    this.client = new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      forcePathStyle: config.forcePathStyle,

      credentials:
        config.accessKeyId &&
        config.secretAccessKey
          ? {
              accessKeyId: config.accessKeyId,
              secretAccessKey:
                config.secretAccessKey,
              sessionToken: config.sessionToken,
            }
          : undefined,
    });
  }

  async putObject(input: {
    key: string;
    body: Buffer;
    contentType: string;
  }): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.config.bucket,
        Key: input.key,
        Body: input.body,
        ContentType: input.contentType,
      }),
    );
  }

  createUploadUrl(input: {
    key: string;
    contentType: string;
    expiresInSeconds?: number;
  }): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.config.bucket,
      Key: input.key,
      ContentType: input.contentType,
    });

    return getSignedUrl(
      this.client,
      command,
      {
        expiresIn:
          input.expiresInSeconds ?? 300,
      },
    );
  }

  createDownloadUrl(input: {
    key: string;
    expiresInSeconds?: number;
  }): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.config.bucket,
      Key: input.key,
    });

    return getSignedUrl(
      this.client,
      command,
      {
        expiresIn:
          input.expiresInSeconds ?? 300,
      },
    );
  }

  async deleteObject(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
      }),
    );
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();
    try {
      await this.client.send(
        new HeadBucketCommand({
          Bucket: this.config.bucket,
        }),
      );
      return {
        provider: "s3",
        configured: true,
        healthy: true,
        checkedAt,
      };
    } catch (error) {
      return {
        provider: "s3",
        configured: true,
        healthy: false,
        message:
          error instanceof Error ? error.message : String(error),
        checkedAt,
      };
    }
  }
}
