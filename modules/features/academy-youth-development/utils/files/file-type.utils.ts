export interface DetectedFileType {
  mimeType: string;
  extension: string;
}

export function detectFileType(
  bytes: Uint8Array,
): DetectedFileType | null {
  const startsWith = (...signature: number[]) =>
    signature.every(
      (byte, index) => bytes[index] === byte,
    );

  if (startsWith(0x25, 0x50, 0x44, 0x46, 0x2d)) {
    return {
      mimeType: "application/pdf",
      extension: "pdf",
    };
  }

  if (
    startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
  ) {
    return {
      mimeType: "image/png",
      extension: "png",
    };
  }

  if (startsWith(0xff, 0xd8, 0xff)) {
    return {
      mimeType: "image/jpeg",
      extension: "jpg",
    };
  }

  if (
    startsWith(0x47, 0x49, 0x46, 0x38, 0x37, 0x61) ||
    startsWith(0x47, 0x49, 0x46, 0x38, 0x39, 0x61)
  ) {
    return {
      mimeType: "image/gif",
      extension: "gif",
    };
  }

  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return {
      mimeType: "image/webp",
      extension: "webp",
    };
  }

  if (startsWith(0x50, 0x4b, 0x03, 0x04)) {
    return {
      mimeType: "application/zip",
      extension: "zip",
    };
  }

  return null;
}

export function assertAllowedFileType(
  bytes: Uint8Array,
  allowedMimeTypes: readonly string[],
): DetectedFileType {
  const detected = detectFileType(bytes);

  if (
    !detected ||
    !allowedMimeTypes.includes(detected.mimeType)
  ) {
    throw new Error("Unsupported or unrecognised file type");
  }

  return detected;
}
