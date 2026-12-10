import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getDevelopmentObjectiveService,
} from "../services/index.ts";
import type {
  DevelopmentObjectiveListQuery,
  CreateDevelopmentObjectiveInput,
  UpdateDevelopmentObjectiveInput,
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
    const service = await getDevelopmentObjectiveService();
    const result = await service.list(
      clubId,
      req.query as unknown as DevelopmentObjectiveListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDevelopmentObjectiveService();
    const objective = await service.create(
      clubId,
      actorId,
      req.body as CreateDevelopmentObjectiveInput,
      req.requestId,
    );
    res.status(201).json({ data: objective });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDevelopmentObjectiveService();
    const objective = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: objective });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDevelopmentObjectiveService();
    const objective = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateDevelopmentObjectiveInput,
    );
    res.json({ data: objective });
  },
};
