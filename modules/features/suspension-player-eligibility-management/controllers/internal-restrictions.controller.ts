import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getInternalRestrictionService } from "../services/index.ts";
import type {
  CreateInternalRestrictionInput,
  InternalRestrictionListQuery,
  UpdateInternalRestrictionInput,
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
    const service = await getInternalRestrictionService();
    const result = await service.list(
      clubId,
      req.query as unknown as InternalRestrictionListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getInternalRestrictionService();
    const restriction = await service.create(
      clubId,
      actorId,
      req.body as CreateInternalRestrictionInput,
      req.requestId,
    );
    res.status(201).json({ data: restriction });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getInternalRestrictionService();
    const restriction = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: restriction });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getInternalRestrictionService();
    const restriction = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateInternalRestrictionInput,
      req.requestId,
    );
    res.json({ data: restriction });
  },

  async approve(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getInternalRestrictionService();
    const restriction = await service.approve(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: restriction });
  },

  async reject(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getInternalRestrictionService();
    const restriction = await service.reject(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: restriction });
  },
};
