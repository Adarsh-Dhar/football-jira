import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getTravellerManifestService } from "../services/index.ts";
import type {
  CreateTravellerManifestInput,
  TravellerManifestListQuery,
  UpdateTravellerManifestInput,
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
        const service = await getTravellerManifestService();
        const result = await service.list(
          clubId,
          req.query as unknown as TravellerManifestListQuery,
        );
        res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getTravellerManifestService();
        const record = await service.create(
          clubId,
          actorId,
          req.body as CreateTravellerManifestInput,
          req.requestId,
        );
        res.status(201).json({ data: record });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
        const service = await getTravellerManifestService();
        const record = await service.get(
          clubId,
          req.params.id as string,
        );
        res.json({ data: record });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getTravellerManifestService();
        const record = await service.update(
          clubId,
          actorId,
          req.params.id as string,
          req.body as UpdateTravellerManifestInput,
          req.requestId,
        );
        res.json({ data: record });
  },
};
