import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getThresholdRuleService } from "../services/index.ts";
import type {
  CreateThresholdRuleInput,
  ThresholdRuleListQuery,
  UpdateThresholdRuleInput,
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
    const service = await getThresholdRuleService();
    const result = await service.list(
      clubId,
      req.query as unknown as ThresholdRuleListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getThresholdRuleService();
    const rule = await service.create(
      clubId,
      actorId,
      req.body as CreateThresholdRuleInput,
      req.requestId,
    );
    res.status(201).json({ data: rule });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getThresholdRuleService();
    const rule = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: rule });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getThresholdRuleService();
    const rule = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateThresholdRuleInput,
      req.requestId,
    );
    res.json({ data: rule });
  },

  async approve(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getThresholdRuleService();
    const rule = await service.approve(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: rule });
  },

  async reject(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getThresholdRuleService();
    const rule = await service.reject(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: rule });
  },
};
