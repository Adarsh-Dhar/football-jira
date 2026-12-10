import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getSquadSelectionService } from "../services/index.ts";
import type {
  CreateSquadSelectionInput,
  SquadSelectionListQuery,
  UpdateSquadSelectionInput,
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
    const service = await getSquadSelectionService();
    const result = await service.list(
      clubId,
      req.query as unknown as SquadSelectionListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadSelectionService();
    const selection = await service.create(
      clubId,
      actorId,
      req.body as CreateSquadSelectionInput,
      req.requestId,
    );
    res.status(201).json({ data: selection });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSquadSelectionService();
    const selection = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: selection });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadSelectionService();
    const selection = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateSquadSelectionInput,
    );
    res.json({ data: selection });
  },

  async approve(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadSelectionService();
    const selection = await service.approve(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: selection });
  },

  async reject(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadSelectionService();
    const selection = await service.reject(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: selection });
  },
};
