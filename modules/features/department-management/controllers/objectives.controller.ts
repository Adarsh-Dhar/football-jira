import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getObjectiveService } from "../services/index.ts";
import type {
  CreateObjectiveInput,
  ObjectiveListQuery,
  UpdateObjectiveInput,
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
    const service = await getObjectiveService();
    const result = await service.list(
      clubId,
      req.query as unknown as ObjectiveListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getObjectiveService();
    const objective = await service.create(
      clubId,
      actorId,
      req.body as CreateObjectiveInput,
      req.requestId,
    );
    res.status(201).json({ data: objective });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getObjectiveService();
    const objective = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: objective });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getObjectiveService();
    const objective = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateObjectiveInput,
      req.requestId,
    );
    res.json({ data: objective });
  },
};
