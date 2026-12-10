import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getSquadPlayerService } from "../services/index.ts";
import type {
  CreateSquadPlayerInput,
  SquadPlayerListQuery,
  UpdateSquadPlayerInput,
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
    const service = await getSquadPlayerService();
    const result = await service.list(
      clubId,
      req.query as unknown as SquadPlayerListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadPlayerService();
    const player = await service.create(
      clubId,
      actorId,
      req.body as CreateSquadPlayerInput,
      req.requestId,
    );
    res.status(201).json({ data: player });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSquadPlayerService();
    const player = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: player });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadPlayerService();
    const player = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateSquadPlayerInput,
    );
    res.json({ data: player });
  },

};
