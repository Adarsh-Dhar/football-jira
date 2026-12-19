import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getActionPlanService } from "../services/index.ts";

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
    const service = await getActionPlanService();
    const result = await service.list(clubId, req.query);
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getActionPlanService();
    const plan = await service.create(
      clubId,
      actorId,
      req.body,
    );
    res.status(201).json({ data: plan });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getActionPlanService();
    const plan = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: plan });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getActionPlanService();
    const plan = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body,
    );
    res.json({ data: plan });
  },

  async reject(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getActionPlanService();
    const plan = await service.reject(clubId, actorId, req.params.id as string);
    res.json({ data: plan });
  },

  async beginJiraApproval(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getActionPlanService();
    const result = await service.beginJiraApproval(
      clubId,
      actorId,
      req.params.id as string,
      typeof req.body?.token === "string" ? req.body.token : undefined,
    );
    res.json({ data: result });
  },

  async releaseJiraApproval(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getActionPlanService();
    const plan = await service.releaseJiraApproval(
      clubId,
      req.params.id as string,
      String(req.body?.token ?? ""),
    );
    res.json({ data: plan });
  },
};
