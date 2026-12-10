import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getClearanceService } from "../services/index.ts";
import type {
  CreateClearanceInput,
  ClearanceListQuery,
  UpdateClearanceInput,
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
    const service = await getClearanceService();
    const result = await service.list(
      clubId,
      req.query as unknown as ClearanceListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getClearanceService();
    const clearance = await service.create(
      clubId,
      actorId,
      req.body as CreateClearanceInput,
      req.requestId,
    );
    res.status(201).json({ data: clearance });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getClearanceService();
    const clearance = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: clearance });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getClearanceService();
    const clearance = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateClearanceInput,
    );
    res.json({ data: clearance });
  },
  async approve(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getClearanceService();
    const clearance = await service.approve(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: clearance });
  },

  async reject(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getClearanceService();
    const clearance = await service.reject(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: clearance });
  },
};
