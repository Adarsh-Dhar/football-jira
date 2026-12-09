export class OperationTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`Operation timed out after ${timeoutMs}ms`);
    this.name = "OperationTimeoutError";
  }
}

/**
 * The operation receives an AbortSignal and should honour it.
 * Promise.race alone cannot forcibly stop an uncooperative task.
 */
export async function withTimeout<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
  parentSignal?: AbortSignal,
): Promise<T> {
  if (
    !Number.isFinite(timeoutMs) ||
    timeoutMs <= 0
  ) {
    throw new Error("timeoutMs must be positive");
  }

  const controller = new AbortController();

  const onParentAbort = () => controller.abort();

  if (parentSignal?.aborted) {
    controller.abort();
  } else {
    parentSignal?.addEventListener(
      "abort",
      onParentAbort,
      { once: true },
    );
  }

  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new OperationTimeoutError(timeoutMs));
    }, timeoutMs);
  });

  try {
    if (controller.signal.aborted) {
      throw new Error("Operation aborted");
    }

    return await Promise.race([
      operation(controller.signal),
      timeout,
    ]);
  } finally {
    if (timer) clearTimeout(timer);

    parentSignal?.removeEventListener(
      "abort",
      onParentAbort,
    );
  }
}
