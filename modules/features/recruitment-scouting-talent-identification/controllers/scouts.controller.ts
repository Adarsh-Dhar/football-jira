import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getScoutsService } from "../services/index.ts";
import type { ScoutsListQuery } from "../services/index.ts";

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
    const service = await getScoutsService();
    const result = await service.list(
      clubId,
      req.query as unknown as ScoutsListQuery,
    );
    res.json(result);
  },

  async me(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getScoutsService();
    const record = await service.me(clubId, actorId);
    res.json({ data: record });
  },

  async members(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getScoutsService();
    const data = await service.listMembers(clubId);
    res.json({ data });
  },

  async link(req: Request, res: Response) {
    const { clubId } = context(req);
    const { staffId, userId } = req.body as {
      staffId: string;
      userId: string;
    };
    const service = await getScoutsService();
    const record = await service.link(clubId, staffId, userId);
    res.status(201).json({ data: record });
  },

  async linkSelf(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const { staffId } = req.body as { staffId: string };
    const service = await getScoutsService();
    const record = await service.linkSelf(clubId, actorId, staffId);
    res.status(201).json({ data: record });
  },
};
