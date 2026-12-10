import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getTransferWindowService } from "../services/index.ts";
import type {
  CreateTransferWindowInput,
  TransferWindowListQuery,
  UpdateTransferWindowInput,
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
    const service = await getTransferWindowService();
    const result = await service.list(
      clubId,
      req.query as unknown as TransferWindowListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTransferWindowService();
    const transferWindow = await service.create(
      clubId,
      actorId,
      req.body as CreateTransferWindowInput,
      req.requestId,
    );
    res.status(201).json({ data: transferWindow });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTransferWindowService();
    const transferWindow = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: transferWindow });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTransferWindowService();
    const transferWindow = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateTransferWindowInput,
      req.requestId,
    );
    res.json({ data: transferWindow });
  },
};
