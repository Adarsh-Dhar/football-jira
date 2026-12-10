import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getMatchweekTaskService } from "../services/index.ts";
import type {
  CreateMatchweekTaskInput,
  MatchweekTaskListQuery,
  UpdateMatchweekTaskInput,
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
    const service = await getMatchweekTaskService();
    const result = await service.list(
      clubId,
      req.query as unknown as MatchweekTaskListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchweekTaskService();
    const task = await service.create(
      clubId,
      actorId,
      req.body as CreateMatchweekTaskInput,
      req.requestId,
    );
    res.status(201).json({ data: task });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getMatchweekTaskService();
    const task = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: task });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchweekTaskService();
    const task = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateMatchweekTaskInput,
    );
    res.json({ data: task });
  },
};
