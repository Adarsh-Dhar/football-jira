import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getReportService } from "../services/index.ts";
import type {
  CreateReportInput,
  ReportListQuery,
  UpdateReportInput,
} from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return { clubId: req.clubId, actorId: req.auth?.userId };
}

export const controller = {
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
    const { clubId, actorId } = context(req);
    const service = await getReportService();
    const report = await service.create(
      clubId,
      actorId,
      req.body as CreateReportInput,
      req.requestId,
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
    const { clubId, actorId } = context(req);
    const service = await getReportService();
    const report = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateReportInput,
      req.requestId,
    );
    res.json({ data: report });
  },
};
