import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getRehabSessionService } from "../services/index.ts";
import type {
  CreateRehabSessionInput,
  RehabSessionListQuery,
  UpdateRehabSessionInput,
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
    const service = await getRehabSessionService();
    const result = await service.list(
      clubId,
      req.query as unknown as RehabSessionListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRehabSessionService();
    const rehabSession = await service.create(
      clubId,
      actorId,
      req.body as CreateRehabSessionInput,
      req.requestId,
    );
    res.status(201).json({ data: rehabSession });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getRehabSessionService();
    const rehabSession = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: rehabSession });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRehabSessionService();
    const rehabSession = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateRehabSessionInput,
    );
    res.json({ data: rehabSession });
  },
};
