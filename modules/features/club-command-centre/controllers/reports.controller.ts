import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getReportService,
  type CreateReportInput,
  type ReportListQuery,
  type UpdateReportInput,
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

const reportsController = {
  async list(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getReportService();
    const result = await service.list(
      clubId,
      req.query as unknown as ReportListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getReportService();
    const report = await service.create(
      clubId,
      actorId,
      req.body as CreateReportInput,
      correlationId,
    );
    res.status(201).json({ data: report });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getReportService();
    const report = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: report });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getReportService();
    const report = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateReportInput,
      correlationId,
    );
    res.json({ data: report });
  },
};

export { reportsController };
export default reportsController;

// Alias kept for the scaffold route wiring.
export const controller = reportsController;
