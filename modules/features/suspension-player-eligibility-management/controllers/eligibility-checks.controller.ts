import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getEligibilityCheckService } from "../services/index.ts";
import type {
  CreateEligibilityCheckInput,
  EligibilityCheckListQuery,
  UpdateEligibilityCheckInput,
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
    const service = await getEligibilityCheckService();
    const result = await service.list(
      clubId,
      req.query as unknown as EligibilityCheckListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getEligibilityCheckService();
    const check = await service.create(
      clubId,
      actorId,
      req.body as CreateEligibilityCheckInput,
      req.requestId,
    );
    res.status(201).json({ data: check });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getEligibilityCheckService();
    const check = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: check });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getEligibilityCheckService();
    const check = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateEligibilityCheckInput,
      req.requestId,
    );
    res.json({ data: check });
  },
};
