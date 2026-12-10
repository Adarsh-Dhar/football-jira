import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getCateringOrdersService } from "../services/index.ts";
import type {
  CreateCateringOrdersInput,
  CateringOrdersListQuery,
  UpdateCateringOrdersInput,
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
        const service = await getCateringOrdersService();
        const result = await service.list(
          clubId,
          req.query as unknown as CateringOrdersListQuery,
        );
        res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getCateringOrdersService();
        const record = await service.create(
          clubId,
          actorId,
          req.body as CreateCateringOrdersInput,
          req.requestId,
        );
        res.status(201).json({ data: record });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
        const service = await getCateringOrdersService();
        const record = await service.get(
          clubId,
          req.params.id as string,
        );
        res.json({ data: record });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getCateringOrdersService();
        const record = await service.update(
          clubId,
          actorId,
          req.params.id as string,
          req.body as UpdateCateringOrdersInput,
          req.requestId,
        );
        res.json({ data: record });
  },
};
