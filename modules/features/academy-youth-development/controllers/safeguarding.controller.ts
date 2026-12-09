import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getSafeguardingService,
  type CaseListQuery,
  type CreateReportInput,
  type RecordActionInput,
  type RecordReviewInput,
  type UpdateCaseInput,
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

const safeguardingController = {
  async listCases(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSafeguardingService();
    const result = await service.listCases(
      clubId,
      req.query as unknown as CaseListQuery,
    );
    res.json(result);
  },

  async createReport(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getSafeguardingService();
    const safeguardingCase = await service.createReport(
      clubId,
      actorId,
      req.body as CreateReportInput,
      correlationId,
    );
    res.status(201).json({ data: safeguardingCase });
  },

  async getCase(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSafeguardingService();
    const safeguardingCase = await service.getCase(
      clubId,
      req.params.caseId as string,
    );
    res.json({ data: safeguardingCase });
  },

  async assignCase(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getSafeguardingService();
    const safeguardingCase = await service.assignCase(
      clubId,
      actorId,
      req.params.caseId as string,
      (req.body as { officerId: string }).officerId,
      correlationId,
    );
    res.json({ data: safeguardingCase });
  },

  async updateCase(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getSafeguardingService();
    const safeguardingCase = await service.updateCase(
      clubId,
      actorId,
      req.params.caseId as string,
      req.body as UpdateCaseInput,
      correlationId,
    );
    res.json({ data: safeguardingCase });
  },

  async recordAction(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getSafeguardingService();
    const action = await service.recordAction(
      clubId,
      actorId,
      req.params.caseId as string,
      req.body as RecordActionInput,
      correlationId,
    );
    res.status(201).json({ data: action });
  },

  async recordReview(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getSafeguardingService();
    const review = await service.recordReview(
      clubId,
      actorId,
      req.params.caseId as string,
      req.body as RecordReviewInput,
      correlationId,
    );
    res.status(201).json({ data: review });
  },

  async getAuditHistory(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSafeguardingService();
    const entries = await service.getAuditHistory(
      clubId,
      req.params.caseId as string,
    );
    res.json({ data: entries });
  },
};

export { safeguardingController };
export default safeguardingController;
