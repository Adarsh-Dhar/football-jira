import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getSquadService } from "../services/index.ts";
import type {
  CreateSquadInput,
  SquadListQuery,
  UpdateSquadInput,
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
    const service = await getSquadService();
    const result = await service.list(
      clubId,
      req.query as unknown as SquadListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadService();
    const squad = await service.create(
      clubId,
      actorId,
      req.body as CreateSquadInput,
      req.requestId,
    );
    res.status(201).json({ data: squad });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSquadService();
    const squad = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: squad });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadService();
    const squad = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateSquadInput,
    );
    res.json({ data: squad });
  },

};
