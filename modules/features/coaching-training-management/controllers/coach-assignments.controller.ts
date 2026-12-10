import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getCoachAssignmentService,
} from "../services/index.ts";
import type {
  CoachAssignmentListQuery,
  CreateCoachAssignmentInput,
  UpdateCoachAssignmentInput,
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
    const service = await getCoachAssignmentService();
    const result = await service.list(
      clubId,
      req.query as unknown as CoachAssignmentListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCoachAssignmentService();
    const assignment = await service.create(
      clubId,
      actorId,
      req.body as CreateCoachAssignmentInput,
      req.requestId,
    );
    res.status(201).json({ data: assignment });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getCoachAssignmentService();
    const assignment = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: assignment });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCoachAssignmentService();
    const assignment = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateCoachAssignmentInput,
    );
    res.json({ data: assignment });
  },
};
