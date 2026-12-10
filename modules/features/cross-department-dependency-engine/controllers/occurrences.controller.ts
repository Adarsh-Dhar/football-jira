import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getOccurrenceService } from "../services/index.ts";
import type {
  CreateOccurrenceInput,
  OccurrenceListQuery,
  UpdateOccurrenceInput,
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
    const service = await getOccurrenceService();
    const result = await service.list(
      clubId,
      req.query as unknown as OccurrenceListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getOccurrenceService();
    const occurrence = await service.create(
      clubId,
      actorId,
      req.body as CreateOccurrenceInput,
      req.requestId,
    );
    res.status(201).json({ data: occurrence });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getOccurrenceService();
    const occurrence = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: occurrence });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getOccurrenceService();
    const occurrence = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateOccurrenceInput,
      req.requestId,
    );
    res.json({ data: occurrence });
  },
};
