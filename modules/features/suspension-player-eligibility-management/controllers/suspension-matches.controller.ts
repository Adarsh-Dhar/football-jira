import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getSuspensionMatchService } from "../services/index.ts";
import type {
  CreateSuspensionMatchInput,
  SuspensionMatchListQuery,
  UpdateSuspensionMatchInput,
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
    const service = await getSuspensionMatchService();
    const result = await service.list(
      clubId,
      req.query as unknown as SuspensionMatchListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSuspensionMatchService();
    const match = await service.create(
      clubId,
      actorId,
      req.body as CreateSuspensionMatchInput,
      req.requestId,
    );
    res.status(201).json({ data: match });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSuspensionMatchService();
    const match = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: match });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSuspensionMatchService();
    const match = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateSuspensionMatchInput,
      req.requestId,
    );
    res.json({ data: match });
  },
};
