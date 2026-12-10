import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getDecisionOptionService } from "../services/index.ts";
import type {
  CreateDecisionOptionInput,
  DecisionOptionListQuery,
  UpdateDecisionOptionInput,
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
    const service = await getDecisionOptionService();
    const result = await service.list(
      clubId,
      req.query as unknown as DecisionOptionListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDecisionOptionService();
    const option = await service.create(
      clubId,
      actorId,
      req.body as CreateDecisionOptionInput,
      req.requestId,
    );
    res.status(201).json({ data: option });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDecisionOptionService();
    const option = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: option });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDecisionOptionService();
    const option = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateDecisionOptionInput,
      req.requestId,
    );
    res.json({ data: option });
  },
};
