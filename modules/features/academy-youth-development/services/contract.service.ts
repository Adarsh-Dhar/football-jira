import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  contractApprovalMissing,
  contractNotFound,
  contractSignatureFailed,
  guardianNotFound,
  playerNotFound,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import { createContractEvent } from "../events/index.ts";
import { GuardianRepository } from "../repositories/guardian.repository.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";
import {
  ContractRepository,
  toContract,
} from "../repositories/contract.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

const AGREEMENT_TYPES = [
  "player_contract",
  "guardian_agreement",
  "code_of_conduct",
  "medical_consent",
  "image_consent",
  "other",
] as const;

const AGREEMENT_STATUSES = [
  "draft",
  "pending_approval",
  "approved",
  "rejected",
  "sent_for_signature",
  "signed",
  "terminated",
  "expired",
  "active",
  "voided",
] as const;

/** Statuses from which each workflow action is allowed. */
const TRANSITIONS: Record<string, readonly string[]> = {
  submit: ["draft", "rejected"],
  approve: ["pending_approval"],
  reject: ["pending_approval", "draft"],
  sendForSignature: ["approved"],
  sign: ["sent_for_signature", "approved"],
  terminate: ["signed", "active", "sent_for_signature", "approved"],
};

export interface AgreementListQuery {
  playerId?: string;
  type?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface CreateAgreementInput {
  playerId?: string;
  guardianId?: string;
  type: string;
  title: string;
  terms?: string;
  startDate?: string;
  endDate?: string;
}

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  agreementId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "agreement",
    aggregateId: agreementId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

function assertTransition(
  action: keyof typeof TRANSITIONS,
  from: string,
  id: string,
) {
  if (!TRANSITIONS[action]?.includes(from)) {
    throw new HttpError(
      400,
      `Cannot ${action.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)} an agreement in status '${from}'`,
      { code: "validation_error", details: { agreementId: id } },
    );
  }
}

export class ContractService {
  private readonly contracts: ContractRepository;
  private readonly players: PlayerRepository;
  private readonly guardians: GuardianRepository;

  constructor(
    private readonly db: SqlClient,
    private readonly esign?: {
      sendPdfForSignature(input: {
        pdf: Buffer;
        fileName: string;
        emailSubject: string;
        signer: {
          name: string;
          email: string;
          recipientId: string;
          routingOrder?: string;
        };
        customFields?: Record<string, string>;
      }): Promise<{ envelopeId: string }>;
      getEnvelope(
        envelopeId: string,
      ): Promise<{ status?: string } | unknown>;
    },
  ) {
    this.contracts = new ContractRepository(db);
    this.players = new PlayerRepository(db);
    this.guardians = new GuardianRepository(db);
  }

  async list(clubId: string, query: AgreementListQuery) {
    const { rows, total } = await this.contracts.list(clubId, {
      playerId: query.playerId,
      type: query.type,
      status: query.status,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map(toContract),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async get(clubId: string, agreementId: string) {
    const row = await this.contracts.findById(clubId, agreementId);
    if (!row) {
      throw contractNotFound(agreementId);
    }
    return toContract(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAgreementInput,
    correlationId?: string,
  ) {
    if (
      !AGREEMENT_TYPES.includes(input.type as never)
    ) {
      throw new HttpError(400, `Unknown agreement type: ${input.type}`, {
        code: "validation_error",
      });
    }
    if (input.endDate && input.startDate && input.endDate < input.startDate) {
      throw new HttpError(
        400,
        "End date must be on or after start date",
        { code: "validation_error" },
      );
    }

    if (input.playerId) {
      const player = await this.players.findById(
        clubId,
        input.playerId,
      );
      if (!player) {
        throw playerNotFound(input.playerId);
      }
    }
    if (input.guardianId) {
      const guardian = await this.guardians.findById(
        clubId,
        input.guardianId,
      );
      if (!guardian) {
        throw guardianNotFound(input.guardianId);
      }
    }

    const agreement = await withTransaction(this.db, async (tx) => {
      const repo = new ContractRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        guardianId: input.guardianId,
        type: input.type,
        title: input.title,
        terms: input.terms,
        startDate: input.startDate,
        endDate: input.endDate,
        createdBy: actorId,
      });

      await outbox.append(
        createContractEvent(
          "created",
          toContract(row),
          domainEventMeta(clubId, actorId, row.id, correlationId),
        ),
      );
      return row;
    });

    return toContract(agreement);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    agreementId: string,
    fields: {
      playerId?: string;
      guardianId?: string;
      type?: string;
      title?: string;
      terms?: string;
      startDate?: string;
      endDate?: string;
    },
  ) {
    const existing = await this.contracts.findById(
      clubId,
      agreementId,
    );
    if (!existing) {
      throw contractNotFound(agreementId);
    }
    if (!["draft", "rejected"].includes(existing.status)) {
      throw new HttpError(
        400,
        "Only draft or rejected agreements can be edited",
        { code: "validation_error" },
      );
    }
    if (fields.type && !AGREEMENT_TYPES.includes(fields.type as never)) {
      throw new HttpError(400, `Unknown agreement type: ${fields.type}`, {
        code: "validation_error",
      });
    }

    const updated = await this.contracts.update(
      clubId,
      agreementId,
      fields,
    );
    if (!updated) {
      throw contractNotFound(agreementId);
    }

    await new EventOutboxWriter(this.db).append(
      createContractEvent(
        "created",
        { agreementId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, agreementId),
      ),
    );

    return toContract(updated);
  }

  private async transition(
    clubId: string,
    actorId: string | undefined,
    agreementId: string,
    action: keyof typeof TRANSITIONS,
    toStatus: string,
    eventName: string,
    extra: Record<string, unknown> = {},
    correlationId?: string,
  ) {
    const existing = await this.contracts.findById(
      clubId,
      agreementId,
    );
    if (!existing) {
      throw contractNotFound(agreementId);
    }
    assertTransition(action, existing.status, agreementId);

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ContractRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, agreementId, {
        status: toStatus,
        ...extra,
      });
      if (!row) {
        throw contractNotFound(agreementId);
      }

      await outbox.append(
        createContractEvent(
          eventName as never,
          { ...toContract(row), ...extra },
          domainEventMeta(
            clubId,
            actorId,
            agreementId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toContract(updated);
  }

  async submitForApproval(
    clubId: string,
    actorId: string | undefined,
    agreementId: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      agreementId,
      "submit",
      "pending_approval",
      "submittedForApproval",
      {},
      correlationId,
    );
  }

  async approve(
    clubId: string,
    actorId: string | undefined,
    agreementId: string,
    decision: { decision: string; notes?: string },
    correlationId?: string,
  ) {
    if (decision.decision !== "approved") {
      throw new HttpError(400, "Decision must be 'approved'", {
        code: "validation_error",
      });
    }
    return this.transition(
      clubId,
      actorId,
      agreementId,
      "approve",
      "approved",
      "approved",
      { approvalNotes: decision.notes ?? null },
      correlationId,
    );
  }

  async reject(
    clubId: string,
    actorId: string | undefined,
    agreementId: string,
    decision: { decision: string; notes?: string },
    correlationId?: string,
  ) {
    if (decision.decision !== "rejected") {
      throw new HttpError(400, "Decision must be 'rejected'", {
        code: "validation_error",
      });
    }
    return this.transition(
      clubId,
      actorId,
      agreementId,
      "reject",
      "rejected",
      "rejected",
      { approvalNotes: decision.notes ?? null },
      correlationId,
    );
  }

  async sendForSignature(
    clubId: string,
    actorId: string | undefined,
    agreementId: string,
    input: { signerName: string; signerEmail: string },
    correlationId?: string,
  ) {
    const existing = await this.contracts.findById(
      clubId,
      agreementId,
    );
    if (!existing) {
      throw contractNotFound(agreementId);
    }
    assertTransition("sendForSignature", existing.status, agreementId);

    // When DocuSign is configured the contract PDF is sent as a
    // real envelope; otherwise the envelope id is recorded
    // locally so the workflow can still proceed in development.
    let signatureProvider = "local";
    let envelopeId = `local-${randomUUID()}`;

    if (this.esign) {
      const { buildContractPdf } = await import(
        "../utils/contract-pdf.ts"
      );
      const pdf = buildContractPdf({
        title: existing.title,
        terms: existing.terms,
        agreementId,
      });
      const envelope = await this.esign.sendPdfForSignature({
        pdf,
        fileName: `contract-${agreementId}.pdf`,
        emailSubject: `Contract for signature: ${existing.title}`,
        signer: {
          name: input.signerName,
          email: input.signerEmail,
          recipientId: "1",
        },
        customFields: {
          academyClubId: clubId,
          academyAgreementId: agreementId,
        },
      });
      signatureProvider = "docusign";
      envelopeId = envelope.envelopeId;
    }

    try {
      return await this.transition(
        clubId,
        actorId,
        agreementId,
        "sendForSignature",
        "sent_for_signature",
        "sentForSignature",
        {
          signatureProvider,
          signatureEnvelopeId: envelopeId,
          notes: `Sent to ${input.signerName} <${input.signerEmail}>`,
        },
        correlationId,
      );
    } catch (error) {
      throw contractSignatureFailed(agreementId, error);
    }
  }

  /**
   * Called by the DocuSign Connect webhook (or status polling)
   * when an envelope completes. Verifies the envelope id matches
   * the stored one before marking the contract signed.
   */
  async completeSignature(
    clubId: string,
    agreementId: string,
    envelopeId: string,
    actorId?: string,
    correlationId?: string,
  ) {
    const existing = await this.contracts.findById(
      clubId,
      agreementId,
    );
    if (!existing) {
      throw contractNotFound(agreementId);
    }
    if (
      !existing.signature_envelope_id ||
      existing.signature_envelope_id !== envelopeId
    ) {
      throw new HttpError(
        400,
        "Envelope id does not match this contract",
        { code: "validation_error" },
      );
    }
    return this.markSigned(
      clubId,
      actorId,
      agreementId,
      correlationId,
    );
  }

  async getSignatureStatus(clubId: string, agreementId: string) {
    const agreement = await this.get(clubId, agreementId);

    // Poll DocuSign for in-flight envelopes so completion is
    // picked up even if the Connect webhook is not configured.
    if (
      this.esign &&
      agreement.signatureProvider === "docusign" &&
      agreement.signatureEnvelopeId &&
      agreement.status === "sent_for_signature"
    ) {
      const envelope = (await this.esign.getEnvelope(
        agreement.signatureEnvelopeId,
      )) as { status?: string };
      if (envelope?.status === "completed") {
        await this.markSigned(clubId, undefined, agreementId);
        const refreshed = await this.get(clubId, agreementId);
        return {
          agreementId,
          status: refreshed.status,
          signatureProvider: refreshed.signatureProvider,
          signatureEnvelopeId: refreshed.signatureEnvelopeId,
          signedAt: refreshed.signedAt,
        };
      }
    }

    return {
      agreementId,
      status: agreement.status,
      signatureProvider: agreement.signatureProvider,
      signatureEnvelopeId: agreement.signatureEnvelopeId,
      signedAt: agreement.signedAt,
    };
  }

  async markSigned(
    clubId: string,
    actorId: string | undefined,
    agreementId: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      agreementId,
      "sign",
      "signed",
      "signed",
      { signedAt: new Date().toISOString() },
      correlationId,
    );
  }

  async recordRenewal(
    clubId: string,
    actorId: string | undefined,
    agreementId: string,
    correlationId?: string,
  ) {
    const existing = await this.contracts.findById(
      clubId,
      agreementId,
    );
    if (!existing) {
      throw contractNotFound(agreementId);
    }
    if (!["signed", "active", "expired"].includes(existing.status)) {
      throw new HttpError(
        400,
        `Cannot renew an agreement in status '${existing.status}'`,
        { code: "validation_error" },
      );
    }

    // Extend the term by its original length (or 12 months
    // when no end date was set) and count the renewal.
    const start = existing.start_date
      ? new Date(String(existing.start_date))
      : new Date();
    const end = existing.end_date
      ? new Date(String(existing.end_date))
      : new Date(start.getTime() + 365 * 24 * 60 * 60 * 1000);
    const durationMs = Math.max(
      end.getTime() - start.getTime(),
      365 * 24 * 60 * 60 * 1000,
    );
    const newEnd = new Date(end.getTime() + durationMs);

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ContractRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, agreementId, {
        endDate: newEnd.toISOString().slice(0, 10),
        status: "active",
        renewals: (existing.renewals ?? 0) + 1,
      });
      if (!row) {
        throw contractNotFound(agreementId);
      }

      await outbox.append(
        createContractEvent(
          "renewed",
          toContract(row),
          domainEventMeta(
            clubId,
            actorId,
            agreementId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toContract(updated);
  }

  async terminate(
    clubId: string,
    actorId: string | undefined,
    agreementId: string,
    input: { reason: string; effectiveDate?: string },
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      agreementId,
      "terminate",
      "terminated",
      "terminated",
      {
        notes: input.reason,
        endDate: input.effectiveDate ?? undefined,
      },
      correlationId,
    );
  }
}

export async function getContractService(): Promise<ContractService> {
  const { createAcademyIntegrations } = await import(
    "../integrations/factory.ts"
  );
  return new ContractService(
    await getDatabaseClient(),
    createAcademyIntegrations().eSignature,
  );
}
