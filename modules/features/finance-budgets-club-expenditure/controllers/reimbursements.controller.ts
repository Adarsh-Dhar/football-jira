import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getReimbursementsService } from "../services/index.ts";
import type {
  RecordReimbursementInput,
  ReimbursementsListQuery,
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
    const service = await getReimbursementsService();
    const result = await service.listForReport(
      clubId,
      req.params.id as string,
      req.query as unknown as ReimbursementsListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getReimbursementsService();
    const result = await service.record(
      clubId,
      actorId,
      req.params.id as string,
      req.body as RecordReimbursementInput,
      req.requestId,
    );
    res.status(201).json({ data: result });
  },
};
