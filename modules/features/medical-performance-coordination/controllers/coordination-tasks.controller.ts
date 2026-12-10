import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getCoordinationTaskService } from "../services/index.ts";
import type {
  CreateCoordinationTaskInput,
  CoordinationTaskListQuery,
  UpdateCoordinationTaskInput,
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
    const service = await getCoordinationTaskService();
    const result = await service.list(
      clubId,
      req.query as unknown as CoordinationTaskListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCoordinationTaskService();
    const coordinationTask = await service.create(
      clubId,
      actorId,
      req.body as CreateCoordinationTaskInput,
      req.requestId,
    );
    res.status(201).json({ data: coordinationTask });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getCoordinationTaskService();
    const coordinationTask = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: coordinationTask });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCoordinationTaskService();
    const coordinationTask = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateCoordinationTaskInput,
      req.requestId,
    );
    res.json({ data: coordinationTask });
  },
};
