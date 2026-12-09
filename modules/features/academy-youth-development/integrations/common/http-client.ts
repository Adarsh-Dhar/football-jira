import { IntegrationError } from "./errors.ts";
import { numberEnv } from "./env.ts";

export interface HttpOptions {
  provider: string;
  timeoutMs?: number;
  retries?: number;
  idempotencyKey?: string;
}

function retryDelay(
  response: Response | undefined,
  attempt: number,
): number {
  const retryAfter = response?.headers.get("retry-after");

  if (retryAfter) {
    const seconds = Number(retryAfter);

    if (Number.isFinite(seconds)) {
      return Math.min(seconds * 1000, 10_000);
    }

    const date = Date.parse(retryAfter);

    if (Number.isFinite(date)) {
      return Math.min(
        Math.max(date - Date.now(), 0),
        10_000,
      );
    }
  }

  return Math.min(250 * 2 ** attempt, 4_000);
}

function canRetry(
  method: string,
  idempotencyKey?: string,
): boolean {
  return (
    ["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase()) ||
    Boolean(idempotencyKey)
  );
}

export async function requestJson<T>(
  url: string | URL,
  init: RequestInit,
  options: HttpOptions,
): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();

  const retries = canRetry(method, options.idempotencyKey)
    ? options.retries ??
      numberEnv("INTEGRATION_HTTP_RETRIES", 2)
    : 0;

  const timeoutMs =
    options.timeoutMs ??
    numberEnv("INTEGRATION_HTTP_TIMEOUT_MS", 15_000);

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      timeoutMs,
    );

    let response: Response | undefined;

    try {
      const headers = new Headers(init.headers);

      headers.set(
        "accept",
        headers.get("accept") ?? "application/json",
      );

      if (options.idempotencyKey) {
        headers.set(
          "Idempotency-Key",
          options.idempotencyKey,
        );
      }

      response = await fetch(url, {
        ...init,
        method,
        headers,
        signal: controller.signal,
      });

      const raw = await response.text();

      let body: unknown = undefined;

      if (raw) {
        try {
          body = JSON.parse(raw);
        } catch {
          body = raw;
        }
      }

      if (!response.ok) {
        const providerMessage =
          typeof body === "object" &&
          body !== null &&
          "message" in body
            ? String(
                (body as { message: unknown }).message,
              )
            : `HTTP ${response.status} from ${options.provider}`;

        const transient =
          response.status === 408 ||
          response.status === 429 ||
          response.status >= 500;

        const error = new IntegrationError({
          provider: options.provider,
          message: providerMessage,
          status: response.status,
          providerCode:
            typeof body === "object" &&
            body !== null &&
            "code" in body
              ? String(
                  (body as { code: unknown }).code,
                )
              : undefined,
          retryable: transient,
          details: body,
        });

        if (transient && attempt < retries) {
          await new Promise((resolve) =>
            setTimeout(
              resolve,
              retryDelay(response, attempt),
            ),
          );

          continue;
        }

        throw error;
      }

      return body as T;
    } catch (error) {
      lastError = error;

      if (error instanceof IntegrationError) {
        throw error;
      }

      const retryable =
        error instanceof Error &&
        (error.name === "AbortError" ||
          error.name === "TypeError");

      if (!retryable || attempt >= retries) {
        throw new IntegrationError({
          provider: options.provider,
          message: retryable
            ? `${options.provider} request timed out or failed`
            : `${options.provider} request failed`,
          retryable,
          cause: error,
        });
      }

      await new Promise((resolve) =>
        setTimeout(
          resolve,
          retryDelay(response, attempt),
        ),
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new IntegrationError({
    provider: options.provider,
    message: "Request failed",
    cause: lastError,
  });
}

export async function requestText(
  url: string | URL,
  init: RequestInit,
  provider: string,
  timeoutMs?: number,
): Promise<string> {
  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    timeoutMs ?? 30_000,
  );

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
    });

    const body = await response.text();

    if (!response.ok) {
      throw new IntegrationError({
        provider,
        message: `${provider} returned HTTP ${response.status}`,
        status: response.status,
        retryable:
          response.status === 429 ||
          response.status >= 500,
        details: body.slice(0, 2_000),
      });
    }

    return body;
  } catch (error) {
    if (error instanceof IntegrationError) {
      throw error;
    }

    throw new IntegrationError({
      provider,
      message: `${provider} request failed`,
      cause: error,
      retryable: true,
    });
  } finally {
    clearTimeout(timeout);
  }
}

export function bearerHeaders(
  accessToken: string,
): Record<string, string> {
  return {
    authorization: `Bearer ${accessToken}`,
    accept: "application/json",
  };
}
