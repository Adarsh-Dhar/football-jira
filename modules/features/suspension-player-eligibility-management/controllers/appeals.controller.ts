import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getAppealService } from "../services/index.ts";
import type {
  AppealListQuery,
  CreateAppealInput,
  UpdateAppealInput,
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
    const service = await getAppealService();
    const result = await service.list(
      clubId,
      req.query as unknown as AppealListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAppealService();
    const appeal = await service.create(
      clubId,
      actorId,
      req.body as CreateAppealInput,
      req.requestId,
    );
    res.status(201).json({ data: appeal });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAppealService();
    const appeal = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: appeal });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAppealService();
    const appeal = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateAppealInput,
      req.requestId,
    );
    res.json({ data: appeal });
  },
};
