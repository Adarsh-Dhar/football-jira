import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getSessionService,
} from "../services/index.ts";
import type {
  SessionListQuery,
  CreateSessionInput,
  UpdateSessionInput,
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
    const service = await getSessionService();
    const result = await service.list(
      clubId,
      req.query as unknown as SessionListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSessionService();
    const session = await service.create(
      clubId,
      actorId,
      req.body as CreateSessionInput,
      req.requestId,
    );
    res.status(201).json({ data: session });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSessionService();
    const session = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: session });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSessionService();
    const session = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateSessionInput,
      req.requestId,
    );
    res.json({ data: session });
  },
};
