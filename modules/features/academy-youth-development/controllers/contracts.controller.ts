import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { optionalEnv } from "../integrations/common/env.ts";
import { verifyHmacSha256Base64 } from "../integrations/common/webhook-security.ts";
import {
  getContractService,
  type AgreementListQuery,
} from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
  correlationId?: string;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return {
    clubId: req.clubId,
    actorId: req.auth?.userId,
    correlationId: req.requestId,
  };
}

const contractsController = {
  async listAgreements(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getContractService();
    const result = await service.list(
      clubId,
      req.query as unknown as AgreementListQuery,
    );
    res.json(result);
  },

  async createAgreement(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getContractService();
    const agreement = await service.create(
      clubId,
      actorId,
      req.body,
      correlationId,
    );
    res.status(201).json({ data: agreement });
  },

  async getAgreement(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getContractService();
    const agreement = await service.get(
      clubId,
      req.params.agreementId as string,
    );
    res.json({ data: agreement });
  },

  async updateAgreement(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getContractService();
    const agreement = await service.update(
      clubId,
      actorId,
      req.params.agreementId as string,
      req.body,
    );
    res.json({ data: agreement });
  },

  async submitForApproval(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getContractService();
    const agreement = await service.submitForApproval(
      clubId,
      actorId,
      req.params.agreementId as string,
      correlationId,
    );
    res.json({ data: agreement });
  },

  async approveAgreement(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getContractService();
    const agreement = await service.approve(
      clubId,
      actorId,
      req.params.agreementId as string,
      req.body,
      correlationId,
    );
    res.json({ data: agreement });
  },

  async rejectAgreement(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getContractService();
    const agreement = await service.reject(
      clubId,
      actorId,
      req.params.agreementId as string,
      req.body,
      correlationId,
    );
    res.json({ data: agreement });
  },

  async sendForSignature(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getContractService();
    const agreement = await service.sendForSignature(
      clubId,
      actorId,
      req.params.agreementId as string,
      req.body,
      correlationId,
    );
    res.json({ data: agreement });
  },

  async getSignatureStatus(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getContractService();
    const status = await service.getSignatureStatus(
      clubId,
      req.params.agreementId as string,
    );
    res.json({ data: status });
  },

  async markAgreementSigned(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getContractService();
    const agreement = await service.markSigned(
      clubId,
      actorId,
      req.params.agreementId as string,
      correlationId,
    );
    res.json({ data: agreement });
  },

  async recordRenewal(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getContractService();
    const agreement = await service.recordRenewal(
      clubId,
      actorId,
      req.params.agreementId as string,
      correlationId,
    );
    res.json({ data: agreement });
  },

  async terminateAgreement(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getContractService();
    const agreement = await service.terminate(
      clubId,
      actorId,
      req.params.agreementId as string,
      req.body,
      correlationId,
    );
    res.json({ data: agreement });
  },

  /**
   * DocuSign Connect webhook. The envelope was sent with
   * academyClubId/academyAgreementId custom fields; on
   * 'completed' the contract is marked signed. Idempotent via
   * the contract state machine.
   */
  async docusignWebhook(req: Request, res: Response) {
    // DocuSign Connect signs the raw body with the Connect HMAC
    // key; without it anyone could mark a contract signed.
    const secret = optionalEnv("DOCUSIGN_CONNECT_HMAC_KEY");
    if (!secret && process.env.NODE_ENV === "production") {
      res
        .status(503)
        .json({ error: "DocuSign webhook is not configured" });
      return;
    }
    if (secret) {
      try {
        verifyHmacSha256Base64({
          rawBody:
            (req as Request & { rawBody?: Buffer }).rawBody ??
            Buffer.alloc(0),
          signature: req.header("x-docusign-signature-1"),
          secret,
          provider: "DocuSign",
        });
      } catch {
        res.status(401).json({ error: "Invalid webhook signature" });
        return;
      }
    }

    const body = (req.body ?? {}) as {
      event?: string;
      data?: {
        envelopeId?: string;
        envelopeSummary?: {
          status?: string;
          customFields?: {
            textCustomFields?: { name: string; value: string }[];
          };
        };
      };
    };

    const summary = body.data?.envelopeSummary;
    const fields = Object.fromEntries(
      (summary?.customFields?.textCustomFields ?? []).map((f) => [
        f.name,
        f.value,
      ]),
    );
    const clubId = fields.academyClubId;
    const agreementId = fields.academyAgreementId;
    const envelopeId = body.data?.envelopeId;
    const status = (summary?.status ?? "").toLowerCase();

    if (
      !clubId ||
      !agreementId ||
      !envelopeId ||
      status !== "completed"
    ) {
      res.status(202).json({ received: true });
      return;
    }

    const { runWithClubContext } = await import(
      "../../../shared/database/index.ts"
    );
    await runWithClubContext(clubId, async () => {
      const service = await getContractService();
      await service.completeSignature(
        clubId,
        agreementId,
        envelopeId,
      );
    });
    res.json({ received: true });
  },
};

export { contractsController };
export default contractsController;
