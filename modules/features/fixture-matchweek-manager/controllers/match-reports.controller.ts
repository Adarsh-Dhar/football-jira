import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getMatchReportService } from "../services/index.ts";
import type {
  CreateMatchReportInput,
  MatchReportListQuery,
  UpdateMatchReportInput,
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
    const service = await getMatchReportService();
    const result = await service.list(
      clubId,
      req.query as unknown as MatchReportListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchReportService();
    const report = await service.create(
      clubId,
      actorId,
      req.body as CreateMatchReportInput,
      req.requestId,
    );
    res.status(201).json({ data: report });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getMatchReportService();
    const report = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: report });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchReportService();
    const report = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateMatchReportInput,
    );
    res.json({ data: report });
  },
};
