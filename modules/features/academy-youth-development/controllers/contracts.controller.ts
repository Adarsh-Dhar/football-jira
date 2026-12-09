import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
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
};

export { contractsController };
export default contractsController;
