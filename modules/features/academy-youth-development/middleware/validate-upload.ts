import type {
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from "express";

import { HttpError } from "../errors/app-error.ts";

/**
 * Structural subset of a multer-style uploaded file. The
 * upload parser (multer or equivalent) must run before
 * this middleware.
 */
export interface UploadedFileLike {
  fieldname?: string;
  originalname?: string;
  mimetype?: string;
  size?: number;
  buffer?: Buffer;
}

export interface UploadValidationOptions {
  maxBytes: number;
  allowedMimeTypes: readonly string[];
  /**
   * When true, reject uploads whose declared mimetype is
   * allowed but whose magic bytes do not match a known
   * signature for that type.
   */
  verifyMagicBytes?: boolean;
}

const MAGIC_SIGNATURES: Record<
  string,
  { offset: number; bytes: number[] }[]
> = {
  "application/pdf": [
    { offset: 0, bytes: [0x25, 0x50, 0x44, 0x46] }, // %PDF
  ],
  "image/png": [
    {
      offset: 0,
      bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    },
  ],
  "image/jpeg": [
    { offset: 0, bytes: [0xff, 0xd8, 0xff] },
  ],
  "image/webp": [
    // RIFF....WEBP
    { offset: 0, bytes: [0x52, 0x49, 0x46, 0x46] },
    { offset: 8, bytes: [0x57, 0x45, 0x42, 0x50] },
  ],
};

function magicBytesMatch(
  mimetype: string,
  buffer: Buffer | undefined,
): boolean {
  const signatures = MAGIC_SIGNATURES[mimetype];

  // No known signature to check against - allow.
  if (!signatures || !buffer) {
    return true;
  }

  return signatures.every((sig) =>
    sig.bytes.every(
      (byte, i) => buffer[sig.offset + i] === byte,
    ),
  );
}

/**
 * Validates an uploaded file's size, declared type and
 * (optionally) magic bytes. Run after the multipart parser
 * and before the controller. Attach to routes via
 * upload.single()/upload.fields() upstream.
 */
export function validateUpload(
  options: UploadValidationOptions,
): RequestHandler {
  return (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): void => {
    try {
      const file = (req as Request & {
        file?: UploadedFileLike;
      }).file;

      if (!file) {
        throw new HttpError(400, "No file was uploaded");
      }

      if (
        typeof file.size === "number" &&
        file.size > options.maxBytes
      ) {
        throw new HttpError(
          413,
          `File exceeds the ${options.maxBytes}-byte limit`,
        );
      }

      const mimetype = file.mimetype ?? "";

      if (!options.allowedMimeTypes.includes(mimetype)) {
        throw new HttpError(
          415,
          `File type '${mimetype}' is not permitted`,
        );
      }

      if (
        options.verifyMagicBytes !== false &&
        !magicBytesMatch(mimetype, file.buffer)
      ) {
        throw new HttpError(
          415,
          "File content does not match its declared type",
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

export const academyDocumentUpload = validateUpload({
  maxBytes: 10 * 1024 * 1024,
  allowedMimeTypes: [
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/webp",
  ],
});
