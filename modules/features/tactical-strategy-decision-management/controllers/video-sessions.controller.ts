import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getVideoSessionService } from "../services/index.ts";
import type {
  CreateVideoSessionInput,
  UpdateVideoSessionInput,
  VideoSessionListQuery,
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
    const service = await getVideoSessionService();
    const result = await service.list(
      clubId,
      req.query as unknown as VideoSessionListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getVideoSessionService();
    const session = await service.create(
      clubId,
      actorId,
      req.body as CreateVideoSessionInput,
      req.requestId,
    );
    res.status(201).json({ data: session });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getVideoSessionService();
    const session = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: session });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getVideoSessionService();
    const session = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateVideoSessionInput,
      req.requestId,
    );
    res.json({ data: session });
  },
};
