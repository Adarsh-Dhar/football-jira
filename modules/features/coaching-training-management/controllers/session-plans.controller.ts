import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getSessionPlanService,
} from "../services/index.ts";
import type {
  SessionPlanListQuery,
  CreateSessionPlanInput,
  UpdateSessionPlanInput,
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
    const service = await getSessionPlanService();
    const result = await service.list(
      clubId,
      req.query as unknown as SessionPlanListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSessionPlanService();
    const plan = await service.create(
      clubId,
      actorId,
      req.body as CreateSessionPlanInput,
      req.requestId,
    );
    res.status(201).json({ data: plan });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSessionPlanService();
    const plan = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: plan });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSessionPlanService();
    const plan = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateSessionPlanInput,
    );
    res.json({ data: plan });
  },

  async approve(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSessionPlanService();
    const plan = await service.approve(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: plan });
  },

  async reject(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSessionPlanService();
    const plan = await service.reject(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: plan });
  },
};
