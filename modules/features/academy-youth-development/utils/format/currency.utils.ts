export function getCurrencyFractionDigits(
  currency: string,
  locale = "en-GB",
): number {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).resolvedOptions().maximumFractionDigits ?? 2;
}

export function minorToMajor(
  amountMinor: number,
  currency: string,
  locale = "en-GB",
): number {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new Error("amountMinor must be a safe integer");
  }

  const digits = getCurrencyFractionDigits(
    currency,
    locale,
  );

  return amountMinor / 10 ** digits;
}

export function formatMinorCurrency(
  amountMinor: number,
  currency: string,
  locale = "en-GB",
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(
    minorToMajor(amountMinor, currency, locale),
  );
}

export function majorToMinor(
  amountMajor: number,
  currency: string,
  locale = "en-GB",
): number {
  if (!Number.isFinite(amountMajor)) {
    throw new Error("amountMajor must be finite");
  }

  const digits = getCurrencyFractionDigits(
    currency,
    locale,
  );

  const result = Math.round(
    amountMajor * 10 ** digits,
  );

  if (!Number.isSafeInteger(result)) {
    throw new Error("Currency amount exceeds safe integer range");
  }

  return result;
}
