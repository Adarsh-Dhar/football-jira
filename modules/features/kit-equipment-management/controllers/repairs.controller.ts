import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getRepairsService } from "../services/index.ts";
import type {
  CreateRepairsInput,
  RepairsListQuery,
  UpdateRepairsInput,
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
        const service = await getRepairsService();
        const result = await service.list(
          clubId,
          req.query as unknown as RepairsListQuery,
        );
        res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getRepairsService();
        const record = await service.create(
          clubId,
          actorId,
          req.body as CreateRepairsInput,
          req.requestId,
        );
        res.status(201).json({ data: record });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
        const service = await getRepairsService();
        const record = await service.get(
          clubId,
          req.params.id as string,
        );
        res.json({ data: record });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getRepairsService();
        const record = await service.update(
          clubId,
          actorId,
          req.params.id as string,
          req.body as UpdateRepairsInput,
          req.requestId,
        );
        res.json({ data: record });
  },
};
