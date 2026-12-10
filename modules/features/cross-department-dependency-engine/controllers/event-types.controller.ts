import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getEventTypeService } from "../services/index.ts";
import type {
  CreateEventTypeInput,
  EventTypeListQuery,
  UpdateEventTypeInput,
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
    const service = await getEventTypeService();
    const result = await service.list(
      clubId,
      req.query as unknown as EventTypeListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getEventTypeService();
    const eventType = await service.create(
      clubId,
      actorId,
      req.body as CreateEventTypeInput,
      req.requestId,
    );
    res.status(201).json({ data: eventType });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getEventTypeService();
    const eventType = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: eventType });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getEventTypeService();
    const eventType = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateEventTypeInput,
      req.requestId,
    );
    res.json({ data: eventType });
  },
};
