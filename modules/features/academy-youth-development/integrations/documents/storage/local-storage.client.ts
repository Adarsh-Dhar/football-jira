import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, normalize } from "node:path";

/**
 * Filesystem-backed document storage used when no object
 * store (S3) is configured - primarily for local development
 * and tests. Objects live under `rootDir`; download URLs are
 * returned as `file://` URLs pointing at the stored object.
 */
export class LocalDiskStorageClient {
  constructor(
    private readonly rootDir: string = join(
      process.cwd(),
      "storage",
      "academy-documents",
    ),
  ) {}

  private resolve(key: string): string {
    const path = normalize(join(this.rootDir, key));
    if (!path.startsWith(normalize(this.rootDir))) {
      throw new Error(`Invalid storage key: ${key}`);
    }
    return path;
  }

  async putObject(input: {
    key: string;
    body: Buffer;
    contentType: string;
  }): Promise<void> {
    const path = this.resolve(input.key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, input.body);
  }

  async createDownloadUrl(input: {
    key: string;
    expiresInSeconds?: number;
  }): Promise<string> {
    return `file://${this.resolve(input.key)}`;
  }

  async readObject(key: string): Promise<Buffer> {
    return readFile(this.resolve(key));
  }

  async deleteObject(key: string): Promise<void> {
    await rm(this.resolve(key), { force: true });
  }
}
