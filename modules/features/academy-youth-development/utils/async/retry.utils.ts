export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  maximumDelayMs?: number;
  jitter?: boolean;
  signal?: AbortSignal;
  shouldRetry?: (error: unknown) => boolean;
}

function abortError(): Error {
  const error = new Error("Operation aborted");
  error.name = "AbortError";
  return error;
}

function sleep(
  milliseconds: number,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }

    const timer = setTimeout(() => {
      cleanup();
      resolve();
    }, milliseconds);

    const onAbort = () => {
      clearTimeout(timer);
      cleanup();
      reject(abortError());
    };

    const cleanup = () => {
      signal?.removeEventListener("abort", onAbort);
    };

    signal?.addEventListener("abort", onAbort, {
      once: true,
    });
  });
}

export async function retry<T>(
  operation: (attempt: number) => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const maxAttempts = options.maxAttempts ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 250;
  const maximumDelayMs = options.maximumDelayMs ?? 5_000;

  if (
    !Number.isInteger(maxAttempts) ||
    maxAttempts < 1
  ) {
    throw new Error("maxAttempts must be at least 1");
  }

  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (options.signal?.aborted) {
      throw abortError();
    }

    try {
      return await operation(attempt);
    } catch (error) {
      lastError = error;

      if (attempt === maxAttempts) break;

      if (
        options.shouldRetry &&
        !options.shouldRetry(error)
      ) {
        throw error;
      }

      const exponential = Math.min(
        baseDelayMs * 2 ** (attempt - 1),
        maximumDelayMs,
      );

      const delay = options.jitter
        ? Math.floor(exponential * (0.5 + Math.random() * 0.5))
        : exponential;

      await sleep(delay, options.signal);
    }
  }

  throw lastError;
}
