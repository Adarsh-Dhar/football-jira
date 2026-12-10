import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getSupplyService } from "../services/index.ts";
import type {
  CreateSupplyInput,
  SupplyListQuery,
  UpdateSupplyInput,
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
    const service = await getSupplyService();
    const result = await service.list(
      clubId,
      req.query as unknown as SupplyListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSupplyService();
    const supply = await service.create(
      clubId,
      actorId,
      req.body as CreateSupplyInput,
      req.requestId,
    );
    res.status(201).json({ data: supply });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSupplyService();
    const supply = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: supply });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSupplyService();
    const supply = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateSupplyInput,
      req.requestId,
    );
    res.json({ data: supply });
  },
};
