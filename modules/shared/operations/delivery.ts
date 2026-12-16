// External notification delivery: email and push.
//
// In-app notifications are written by SharedNotificationService.
// For channel 'email' or 'push' this service maintains a delivery
// queue (shared_notification_deliveries): rows are enqueued for
// every undelivered external notification, a provider adapter sends
// them, and failures retry with backoff until max_attempts, then
// dead-letter. Delivery history is queryable per club.
//
// Providers are pluggable: EMAIL_WEBHOOK_URL / PUSH_WEBHOOK_URL
// point at HTTPS endpoints that accept
//   POST { to, subject, text, link, notificationId, clubId }
// (email) or { to, title, body, link, notificationId, clubId }
// (push). Any relay - Resend/SES-HTTPS/Expo/FCM-via-gateway - can
// sit behind those URLs. With no URL configured the channel's
// deliveries are marked 'skipped' so nothing silently fails.
import type { SqlClient } from "../eligibility/sql-client.ts";

export type DeliveryChannel = "email" | "push";
export type DeliveryStatus =
  | "pending"
  | "sent"
  | "failed"
  | "skipped"
  | "dead";

export interface NotificationContact {
  channel: string;
  address: string;
}

export interface NotificationDelivery {
  id: string;
  notificationId: string;
  channel: string;
  destination: string | null;
  status: DeliveryStatus;
  attempts: number;
  lastError: string | null;
  providerRef: string | null;
  sentAt: string | null;
  createdAt: string | null;
}

interface DeliveryRow {
  id: string;
  notification_id: string;
  channel: string;
  destination: string | null;
  status: string;
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  provider_ref: string | null;
  sent_at: string | Date | null;
  created_at: string | Date | null;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function toDelivery(row: DeliveryRow): NotificationDelivery {
  return {
    id: row.id,
    notificationId: row.notification_id,
    channel: row.channel,
    destination: row.destination,
    status: row.status as DeliveryStatus,
    attempts: row.attempts,
    lastError: row.last_error,
    providerRef: row.provider_ref,
    sentAt: iso(row.sent_at),
    createdAt: iso(row.created_at),
  };
}

export interface DeliveryProvider {
  channel: DeliveryChannel;
  /** Send one notification. Return a provider reference on success. */
  send(input: {
    to: string;
    title: string;
    body: string | null;
    link: string | null;
    notificationId: string;
    clubId: string;
  }): Promise<string | void>;
}

const REQUEST_TIMEOUT_MS = 15_000;

/** HTTPS webhook provider for either channel. */
function webhookProvider(
  channel: DeliveryChannel,
  envVar: string,
): DeliveryProvider | null {
  const url = process.env[envVar];
  if (!url) return null;
  return {
    channel,
    async send(input) {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          to: input.to,
          subject: input.title,
          title: input.title,
          text: input.body ?? input.title,
          body: input.body,
          link: input.link,
          notificationId: input.notificationId,
          clubId: input.clubId,
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        throw new Error(
          `${channel} provider failed (${res.status}): ${detail.slice(0, 200)}`,
        );
      }
      const ref = res.headers.get("x-provider-ref");
      return ref ?? undefined;
    },
  };
}

export function resolveDeliveryProvider(
  channel: DeliveryChannel,
): DeliveryProvider | null {
  if (channel === "email") {
    return webhookProvider("email", "EMAIL_WEBHOOK_URL");
  }
  return webhookProvider("push", "PUSH_WEBHOOK_URL");
}

const BACKOFF_BASE_MS = 60_000;

function nextRetryAt(attempts: number): string {
  const delay = BACKOFF_BASE_MS * 2 ** Math.max(0, attempts - 1);
  return new Date(Date.now() + Math.min(delay, 60 * 60_000)).toISOString();
}

export class NotificationDeliveryService {
  constructor(private readonly db: SqlClient) {}

  /** Upsert a user's contact address for a delivery channel. */
  async setContact(
    clubId: string,
    userId: string,
    input: { channel: string; address: string },
  ): Promise<NotificationContact> {
    if (input.channel !== "email" && input.channel !== "push") {
      throw new Error("channel must be 'email' or 'push'");
    }
    const address = input.address.trim();
    if (!address) throw new Error("address is required");
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO shared_notification_contacts
         (club_id, user_id, channel, address)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (club_id, user_id, channel)
       DO UPDATE SET address = EXCLUDED.address, updated_at = now()
       RETURNING channel, address`,
      [clubId, userId, input.channel, address],
    );
    const row = r.rows[0]!;
    return { channel: String(row.channel), address: String(row.address) };
  }

  async listContacts(
    clubId: string,
    userId: string,
  ): Promise<NotificationContact[]> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT channel, address FROM shared_notification_contacts
       WHERE club_id = $1 AND user_id = $2`,
      [clubId, userId],
    );
    return r.rows.map((row) => ({
      channel: String(row.channel),
      address: String(row.address),
    }));
  }

  /** Delivery history for the club (newest first). */
  async listDeliveries(
    clubId: string,
    options: { status?: string; limit?: number } = {},
  ): Promise<NotificationDelivery[]> {
    const params: unknown[] = [clubId];
    let where = "d.club_id = $1";
    if (options.status) {
      params.push(options.status);
      where += ` AND d.status = $${params.length}`;
    }
    params.push(options.limit ?? 100);
    const r = await this.db.query<DeliveryRow>(
      `SELECT d.* FROM shared_notification_deliveries d
       WHERE ${where}
       ORDER BY d.created_at DESC
       LIMIT $${params.length}`,
      params,
    );
    return r.rows.map(toDelivery);
  }

  /**
   * Enqueue deliveries for external-channel notifications that have
   * no delivery row yet. Destination resolves from the recipient's
   * saved contact; club-wide notifications (no recipient) and
   * users without a contact are marked 'skipped' with a reason.
   */
  async enqueuePending(clubId: string): Promise<number> {
    const r = await this.db.query<{ id: string }>(
      `INSERT INTO shared_notification_deliveries
         (club_id, notification_id, channel, destination, status,
          last_error)
       SELECT n.club_id, n.id, n.channel,
              c.address,
              CASE WHEN c.address IS NULL THEN 'skipped' ELSE 'pending' END,
              CASE WHEN c.address IS NULL
                   THEN 'No ' || n.channel || ' contact registered for recipient'
                   ELSE NULL END
       FROM shared_notifications n
       LEFT JOIN shared_notification_contacts c
         ON c.club_id = n.club_id
        AND c.user_id = n.recipient_user_id
        AND c.channel = n.channel
       WHERE n.club_id = $1
         AND n.channel IN ('email', 'push')
         AND n.delivered_at IS NULL
         AND NOT EXISTS (
           SELECT 1 FROM shared_notification_deliveries d
           WHERE d.notification_id = n.id AND d.channel = n.channel
         )
       ON CONFLICT (notification_id, channel) DO NOTHING
       RETURNING id`,
      [clubId],
    );
    return r.rows.length;
  }

  /**
   * Process due deliveries for a club: send via the channel's
   * provider, retry failures with backoff, dead-letter after
   * max_attempts. Returns counts for observability.
   */
  async processPending(
    clubId: string,
    options: {
      limit?: number;
      /** Test/override hook: providers per channel. */
      providers?: Partial<Record<DeliveryChannel, DeliveryProvider>>;
    } = {},
  ): Promise<{ sent: number; failed: number; skipped: number; dead: number }> {
    const counts = { sent: 0, failed: 0, skipped: 0, dead: 0 };
    await this.enqueuePending(clubId);

    const due = await this.db.query<DeliveryRow & {
      title: string;
      body: string | null;
      link: string | null;
    }>(
      `SELECT d.*, n.title, n.body, n.link
       FROM shared_notification_deliveries d
       JOIN shared_notifications n ON n.id = d.notification_id
       WHERE d.club_id = $1
         AND d.status IN ('pending', 'failed')
         AND d.attempts < d.max_attempts
         AND d.next_retry_at <= now()
       ORDER BY d.created_at ASC
       LIMIT $2`,
      [clubId, options.limit ?? 50],
    );

    for (const row of due.rows) {
      const channel = row.channel as DeliveryChannel;
      const provider =
        options.providers?.[channel] ?? resolveDeliveryProvider(channel);

      if (!provider) {
        // No provider configured yet: defer without consuming an
        // attempt so deliveries resume once EMAIL_/PUSH_WEBHOOK_URL
        // is set.
        await this.db.query(
          `UPDATE shared_notification_deliveries
           SET last_error = 'No provider configured for ' || $2,
               next_retry_at = now() + interval '1 hour',
               updated_at = now()
           WHERE id = $1`,
          [row.id, channel],
        );
        counts.skipped += 1;
        continue;
      }

      if (!row.destination) {
        await this.db.query(
          `UPDATE shared_notification_deliveries
           SET status = 'skipped',
               last_error = 'No destination address',
               updated_at = now()
           WHERE id = $1`,
          [row.id],
        );
        counts.skipped += 1;
        continue;
      }

      try {
        const providerRef = await provider.send({
          to: row.destination,
          title: row.title,
          body: row.body,
          link: row.link,
          notificationId: row.notification_id,
          clubId,
        });
        await this.db.query(
          `UPDATE shared_notification_deliveries
           SET status = 'sent', attempts = attempts + 1,
               provider_ref = $2, last_error = NULL,
               sent_at = now(), updated_at = now()
           WHERE id = $1`,
          [row.id, providerRef ?? null],
        );
        // Mark the underlying notification delivered for this channel.
        await this.db.query(
          `UPDATE shared_notifications SET delivered_at = now()
           WHERE id = $1 AND delivered_at IS NULL`,
          [row.notification_id],
        );
        counts.sent += 1;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);
        const attempts = row.attempts + 1;
        const dead = attempts >= row.max_attempts;
        await this.db.query(
          `UPDATE shared_notification_deliveries
           SET status = $2, attempts = $3, last_error = $4,
               next_retry_at = $5, updated_at = now()
           WHERE id = $1`,
          [
            row.id,
            dead ? "dead" : "failed",
            attempts,
            message.slice(0, 500),
            nextRetryAt(attempts),
          ],
        );
        if (dead) counts.dead += 1;
        else counts.failed += 1;
      }
    }

    return counts;
  }
}
