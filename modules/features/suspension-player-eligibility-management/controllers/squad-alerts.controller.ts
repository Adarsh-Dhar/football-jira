import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getSquadAlertService } from "../services/index.ts";
import type {
  CreateSquadAlertInput,
  SquadAlertListQuery,
  UpdateSquadAlertInput,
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
    const service = await getSquadAlertService();
    const result = await service.list(
      clubId,
      req.query as unknown as SquadAlertListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadAlertService();
    const alert = await service.create(
      clubId,
      actorId,
      req.body as CreateSquadAlertInput,
      req.requestId,
    );
    res.status(201).json({ data: alert });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSquadAlertService();
    const alert = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: alert });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadAlertService();
    const alert = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateSquadAlertInput,
      req.requestId,
    );
    res.json({ data: alert });
  },
};
