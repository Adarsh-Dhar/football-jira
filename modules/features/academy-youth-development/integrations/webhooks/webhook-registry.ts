export interface WebhookEvent<T = unknown> {
  provider: string;
  eventId: string;
  eventType: string;
  occurredAt?: string;
  payload: T;
}

export type WebhookHandler = (
  event: WebhookEvent,
) => Promise<void>;

/**
 * In-memory handler registry only.
 *
 * Persist received event IDs in your database
 * to enforce durable idempotency across restarts.
 */
export class WebhookRegistry {
  private readonly handlers = new Map<
    string,
    WebhookHandler
  >();

  register(
    provider: string,
    handler: WebhookHandler,
  ): void {
    this.handlers.set(provider, handler);
  }

  async dispatch(
    event: WebhookEvent,
  ): Promise<void> {
    const handler = this.handlers.get(
      event.provider,
    );

    if (!handler) {
      throw new Error(
        `No webhook handler registered for provider: ${event.provider}`,
      );
    }

    await handler(event);
  }
}
