/**
 * Basic E.164 normalisation.
 *
 * This does not prove that a number is assigned or reachable.
 * Use libphonenumber-js for full country-specific validation.
 */
export function normalizePhoneE164(
  input: string,
  defaultCallingCode?: string,
): string {
  const trimmed = input.trim();
  const digits = trimmed.replace(/[^\d]/g, "");

  let normalized: string;

  if (trimmed.startsWith("+")) {
    normalized = `+${digits}`;
  } else if (defaultCallingCode) {
    const callingCode = defaultCallingCode.replace(/\D/g, "");
    const national = digits.replace(/^0+/, "");

    normalized = `+${callingCode}${national}`;
  } else {
    throw new Error(
      "An international + prefix or default calling code is required",
    );
  }

  if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
    throw new Error("Phone number is not in a basic E.164 format");
  }

  return normalized;
}

export function isBasicE164(value: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(value);
}

export function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, "");

  if (digits.length < 4) return "***";

  return `***${digits.slice(-4)}`;
}
