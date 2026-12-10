import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getSquadMembershipService } from "../services/index.ts";
import type {
  CreateSquadMembershipInput,
  SquadMembershipListQuery,
  UpdateSquadMembershipInput,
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
    const service = await getSquadMembershipService();
    const result = await service.list(
      clubId,
      req.query as unknown as SquadMembershipListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadMembershipService();
    const membership = await service.create(
      clubId,
      actorId,
      req.body as CreateSquadMembershipInput,
      req.requestId,
    );
    res.status(201).json({ data: membership });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSquadMembershipService();
    const membership = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: membership });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSquadMembershipService();
    const membership = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateSquadMembershipInput,
    );
    res.json({ data: membership });
  },

};
