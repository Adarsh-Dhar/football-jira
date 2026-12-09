import type {
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from "express";

export interface StoredResponse {
  status: number;
  body: unknown;
}

export interface IdempotencyStore {
  get(key: string): Promise<StoredResponse | null>;
  set(
    key: string,
    response: StoredResponse,
  ): Promise<void>;
}

/**
 * Default in-memory store. Replace with a persistent store
 * (keyed by user + club + operation) for production so
 * idempotency survives restarts and works across instances.
 */
class MemoryIdempotencyStore implements IdempotencyStore {
  private readonly entries = new Map<
    string,
    { response: StoredResponse; expiresAt: number }
  >();

  constructor(private readonly ttlMs = 24 * 60 * 60 * 1000) {}

  async get(key: string): Promise<StoredResponse | null> {
    const entry = this.entries.get(key);

    if (!entry) {
      return null;
    }

    if (entry.expiresAt <= Date.now()) {
      this.entries.delete(key);
      return null;
    }

    return entry.response;
  }

  async set(
    key: string,
    response: StoredResponse,
  ): Promise<void> {
    this.entries.set(key, {
      response,
      expiresAt: Date.now() + this.ttlMs,
    });
  }
}

let store: IdempotencyStore = new MemoryIdempotencyStore();

export function configureIdempotencyStore(
  idempotencyStore: IdempotencyStore,
): void {
  store = idempotencyStore;
}

function storeKey(req: Request): string | null {
  const header = req.headers["idempotency-key"];

  if (typeof header !== "string" || header.trim() === "") {
    return null;
  }

  return [
    req.auth?.userId ?? "anonymous",
    req.clubId ?? "no-club",
    req.method,
    req.baseUrl + req.path,
    header.trim(),
  ].join("|");
}

/**
 * When an Idempotency-Key header is present, a repeated
 * request replays the stored response instead of executing
 * the operation again. Requests without the header pass
 * through unchanged.
 */
export function idempotency(): RequestHandler {
  return (
    req: Request,
    res: Response,
    next: NextFunction,
  ): void => {
    const key = storeKey(req);

    if (!key) {
      next();
      return;
    }

    void (async () => {
      try {
        const existing = await store.get(key);

        if (existing) {
          res
            .status(existing.status)
            .json(existing.body);
          return;
        }

        const originalJson = res.json.bind(res);
        const originalStatus = res.status.bind(res);

        let statusCode = 200;

        res.status = ((code: number) => {
          statusCode = code;
          return originalStatus(code);
        }) as Response["status"];

        res.json = ((body: unknown) => {
          void store
            .set(key, { status: statusCode, body })
            .catch(() => undefined);

          return originalJson(body);
        }) as Response["json"];

        next();
      } catch (error) {
        next(error);
      }
    })();
  };
}
