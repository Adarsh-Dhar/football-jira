import type { SqlClient } from "../database/database.types.ts";
import { HttpError } from "../errors/app-error.ts";
import { createAcademyIntegrations } from "../integrations/factory.ts";
import type { AcademyDomainEvent } from "../events/event.types.ts";

export interface NotificationRow {
  id: string;
  club_id: string;
  recipient_type: string;
  recipient_id: string;
  channel: "email" | "sms" | "whatsapp" | "push";
  template: string | null;
  subject: string | null;
  body: string | null;
  status: string;
  scheduled_at: string | null;
  sent_at: string | null;
  provider_message_id: string | null;
  error: string | null;
}

export interface DeliveryClients {
  email?: {
    send(input: {
      to: string;
      subject: string;
      textBody?: string;
      htmlBody?: string;
      tag?: string;
    }): Promise<{ MessageID?: string }>;
  };
  messaging?: {
    sendSms(to: string, body: string): Promise<{ sid?: string }>;
    sendWhatsApp(to: string, body: string): Promise<{ sid?: string }>;
  };
  push?: {
    send(input: {
      token: string;
      title: string;
      body: string;
    }): Promise<{ name?: string }>;
  };
}

const CHANNELS = ["email", "sms", "whatsapp", "push"] as const;

export class NotificationService {
  constructor(
    private readonly db: SqlClient,
    private readonly clients: DeliveryClients =
      createAcademyIntegrations(),
  ) {}

  async enqueue(input: {
    clubId: string;
    recipientType: string;
    recipientId: string;
    channel: string;
    template?: string;
    subject?: string;
    body?: string;
    scheduledAt?: string;
  }): Promise<NotificationRow> {
    if (!CHANNELS.includes(input.channel as never)) {
      throw new HttpError(400, `Unknown channel: ${input.channel}`, {
        code: "validation_error",
      });
    }
    const result = await this.db.query<NotificationRow>(
      `INSERT INTO notifications
         (club_id, recipient_type, recipient_id, channel,
          template, subject, body, scheduled_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz)
       RETURNING *`,
      [
        input.clubId,
        input.recipientType,
        input.recipientId,
        input.channel,
        input.template ?? null,
        input.subject ?? null,
        input.body ?? null,
        input.scheduledAt ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) {
      throw new Error("Failed to enqueue notification");
    }
    return row;
  }

  /** academy.notification.requested -> queue a delivery. */
  async handleRequested(event: AcademyDomainEvent): Promise<void> {
    const p = (event.payload ?? {}) as Record<string, unknown>;
    const recipientId =
      (p.recipientId as string | undefined) ?? event.aggregateId;
    if (!recipientId) return;
    await this.enqueue({
      clubId: event.clubId,
      recipientType:
        (p.recipientType as string | undefined) ??
        event.aggregateType ??
        "guardian",
      recipientId,
      channel: (p.channel as string | undefined) ?? "email",
      template: p.template as string | undefined,
      subject: p.subject as string | undefined,
      body: p.body as string | undefined,
      scheduledAt: p.scheduledAt as string | undefined,
    });
  }

  /** Resolve the contact address for a notification recipient. */
  private async resolveContact(
    row: NotificationRow,
  ): Promise<{ address: string | null; pushToken: string | null }> {
    if (row.recipient_type === "guardian") {
      const g = await this.db.query<{
        email: string | null;
        phone: string | null;
      }>(
        `SELECT email, phone FROM guardians
         WHERE club_id = $1 AND id = $2`,
        [row.club_id, row.recipient_id],
      );
      const guardian = g.rows[0];
      if (row.channel === "push") {
        const t = await this.db.query<{ token: string }>(
          `SELECT token FROM guardian_device_tokens
           WHERE club_id = $1 AND guardian_id = $2 AND active
           ORDER BY last_seen_at DESC LIMIT 1`,
          [row.club_id, row.recipient_id],
        );
        const token = t.rows[0]?.token ?? null;
        return { address: token, pushToken: token };
      }
      return {
        address:
          (row.channel === "email"
            ? guardian?.email
            : guardian?.phone) ?? null,
        pushToken: null,
      };
    }

    if (row.recipient_type === "player") {
      // Players are reached through their primary guardian.
      const link = await this.db.query<{ guardian_id: string }>(
        `SELECT guardian_id FROM player_guardians
         WHERE club_id = $1 AND player_id = $2 AND active
         ORDER BY is_primary DESC, created_at
         LIMIT 1`,
        [row.club_id, row.recipient_id],
      );
      const guardianId = link.rows[0]?.guardian_id;
      if (!guardianId) return { address: null, pushToken: null };
      return this.resolveContact({
        ...row,
        recipient_type: "guardian",
        recipient_id: guardianId,
      });
    }

    return { address: null, pushToken: null };
  }

  private async send(
    row: NotificationRow,
    address: string,
  ): Promise<string | null> {
    switch (row.channel) {
      case "email": {
        const client = this.clients.email;
        if (!client) throw new Error("email provider not configured");
        const res = await client.send({
          to: address,
          subject: row.subject ?? row.template ?? "Academy notification",
          textBody: row.body ?? undefined,
          tag: row.template ?? undefined,
        });
        return res.MessageID ?? null;
      }
      case "sms": {
        const client = this.clients.messaging;
        if (!client) throw new Error("sms provider not configured");
        const res = await client.sendSms(address, row.body ?? "");
        return res.sid ?? null;
      }
      case "whatsapp": {
        const client = this.clients.messaging;
        if (!client) throw new Error("whatsapp provider not configured");
        const res = await client.sendWhatsApp(address, row.body ?? "");
        return res.sid ?? null;
      }
      case "push": {
        const client = this.clients.push;
        if (!client) throw new Error("push provider not configured");
        const res = await client.send({
          token: address,
          title: row.subject ?? "Academy notification",
          body: row.body ?? "",
        });
        return res.name ?? null;
      }
      default:
        throw new Error(`Unsupported channel: ${row.channel}`);
    }
  }

  /**
   * Deliver all queued, due notifications. Returns counts so the
   * job handler can report them.
   */
  async dispatchQueued(limit = 50): Promise<{
    sent: number;
    failed: number;
  }> {
    const due = await this.db.query<NotificationRow>(
      `SELECT * FROM notifications
       WHERE status = 'queued'
         AND (scheduled_at IS NULL OR scheduled_at <= now())
       ORDER BY created_at
       LIMIT $1
       FOR UPDATE SKIP LOCKED`,
      [limit],
    );

    let sent = 0;
    let failed = 0;

    for (const row of due.rows) {
      try {
        const { address } = await this.resolveContact(row);
        if (!address) {
          throw new Error(
            `No ${row.channel} contact for ${row.recipient_type} ${row.recipient_id}`,
          );
        }
        const providerMessageId = await this.send(row, address);
        await this.db.query(
          `UPDATE notifications
           SET status = 'sent', sent_at = now(),
               provider_message_id = $2, error = NULL,
               updated_at = now()
           WHERE id = $1`,
          [row.id, providerMessageId],
        );
        sent += 1;
      } catch (error) {
        await this.db.query(
          `UPDATE notifications
           SET status = 'failed',
               error = $2, updated_at = now()
           WHERE id = $1`,
          [
            row.id,
            (error instanceof Error
              ? error.message
              : String(error)
            ).slice(0, 1000),
          ],
        );
        failed += 1;
      }
    }

    return { sent, failed };
  }
}
