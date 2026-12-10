import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getAvailabilityService } from "../services/index.ts";
import type {
  CreateAvailabilityInput,
  AvailabilityListQuery,
  UpdateAvailabilityInput,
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
    const service = await getAvailabilityService();
    const result = await service.list(
      clubId,
      req.query as unknown as AvailabilityListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAvailabilityService();
    const availability = await service.create(
      clubId,
      actorId,
      req.body as CreateAvailabilityInput,
      req.requestId,
    );
    res.status(201).json({ data: availability });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAvailabilityService();
    const availability = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: availability });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAvailabilityService();
    const availability = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateAvailabilityInput,
    );
    res.json({ data: availability });
  },
};
