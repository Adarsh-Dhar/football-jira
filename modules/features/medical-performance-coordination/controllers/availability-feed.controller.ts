import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getAvailabilityFeedService } from "../services/index.ts";
import type {
  CreateAvailabilityFeedInput,
  AvailabilityFeedListQuery,
  UpdateAvailabilityFeedInput,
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
    const service = await getAvailabilityFeedService();
    const result = await service.list(
      clubId,
      req.query as unknown as AvailabilityFeedListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAvailabilityFeedService();
    const availabilityFeed = await service.create(
      clubId,
      actorId,
      req.body as CreateAvailabilityFeedInput,
      req.requestId,
    );
    res.status(201).json({ data: availabilityFeed });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAvailabilityFeedService();
    const availabilityFeed = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: availabilityFeed });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAvailabilityFeedService();
    const availabilityFeed = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateAvailabilityFeedInput,
      req.requestId,
    );
    res.json({ data: availabilityFeed });
  },
};
