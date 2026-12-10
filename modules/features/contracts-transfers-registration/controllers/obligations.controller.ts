import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getObligationService } from "../services/index.ts";
import type {
  CreateObligationInput,
  ObligationListQuery,
  UpdateObligationInput,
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
    const service = await getObligationService();
    const result = await service.list(
      clubId,
      req.query as unknown as ObligationListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getObligationService();
    const obligation = await service.create(
      clubId,
      actorId,
      req.body as CreateObligationInput,
      req.requestId,
    );
    res.status(201).json({ data: obligation });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getObligationService();
    const obligation = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: obligation });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getObligationService();
    const obligation = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateObligationInput,
      req.requestId,
    );
    res.json({ data: obligation });
  },
};
