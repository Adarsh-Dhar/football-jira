import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getSquadCalendarService } from "../services/index.ts";
import type {
  CreateSquadCalendarInput,
  SquadCalendarListQuery,
  UpdateSquadCalendarInput,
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
    const service = await getSquadCalendarService();
    const result = await service.list(
      clubId,
      req.query as unknown as SquadCalendarListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadCalendarService();
    const entry = await service.create(
      clubId,
      actorId,
      req.body as CreateSquadCalendarInput,
      req.requestId,
    );
    res.status(201).json({ data: entry });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSquadCalendarService();
    const entry = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: entry });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadCalendarService();
    const entry = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateSquadCalendarInput,
    );
    res.json({ data: entry });
  },

};
