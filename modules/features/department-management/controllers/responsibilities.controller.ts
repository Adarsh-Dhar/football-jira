import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getResponsibilityService } from "../services/index.ts";
import type {
  CreateResponsibilityInput,
  ResponsibilityListQuery,
  UpdateResponsibilityInput,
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
    const service = await getResponsibilityService();
    const result = await service.list(
      clubId,
      req.query as unknown as ResponsibilityListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getResponsibilityService();
    const responsibility = await service.create(
      clubId,
      actorId,
      req.body as CreateResponsibilityInput,
      req.requestId,
    );
    res.status(201).json({ data: responsibility });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getResponsibilityService();
    const responsibility = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: responsibility });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getResponsibilityService();
    const responsibility = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateResponsibilityInput,
      req.requestId,
    );
    res.json({ data: responsibility });
  },
};
