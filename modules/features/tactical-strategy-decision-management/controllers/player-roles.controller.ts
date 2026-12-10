import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getPlayerRoleService } from "../services/index.ts";
import type {
  CreatePlayerRoleInput,
  PlayerRoleListQuery,
  UpdatePlayerRoleInput,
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
    const service = await getPlayerRoleService();
    const result = await service.list(
      clubId,
      req.query as unknown as PlayerRoleListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getPlayerRoleService();
    const role = await service.create(
      clubId,
      actorId,
      req.body as CreatePlayerRoleInput,
      req.requestId,
    );
    res.status(201).json({ data: role });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getPlayerRoleService();
    const role = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: role });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getPlayerRoleService();
    const role = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdatePlayerRoleInput,
      req.requestId,
    );
    res.json({ data: role });
  },
};
