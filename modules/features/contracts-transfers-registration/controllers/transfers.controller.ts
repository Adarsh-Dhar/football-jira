import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getTransferService } from "../services/index.ts";
import type {
  CreateTransferInput,
  TransferListQuery,
  UpdateTransferInput,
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
    const service = await getTransferService();
    const result = await service.list(
      clubId,
      req.query as unknown as TransferListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTransferService();
    const transfer = await service.create(
      clubId,
      actorId,
      req.body as CreateTransferInput,
      req.requestId,
    );
    res.status(201).json({ data: transfer });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTransferService();
    const transfer = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: transfer });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTransferService();
    const transfer = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateTransferInput,
      req.requestId,
    );
    res.json({ data: transfer });
  },

  async approve(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTransferService();
    const transfer = await service.approve(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: transfer });
  },

  async reject(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTransferService();
    const transfer = await service.reject(
      clubId,
      actorId,
      req.params.id as string,
      (req.body as { reason: string }).reason,
      req.requestId,
    );
    res.json({ data: transfer });
  },
};
