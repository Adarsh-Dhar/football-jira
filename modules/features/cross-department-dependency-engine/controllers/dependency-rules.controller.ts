import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getDependencyRuleService } from "../services/index.ts";
import type {
  CreateDependencyRuleInput,
  DependencyRuleListQuery,
  UpdateDependencyRuleInput,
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
    const service = await getDependencyRuleService();
    const result = await service.list(
      clubId,
      req.query as unknown as DependencyRuleListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDependencyRuleService();
    const rule = await service.create(
      clubId,
      actorId,
      req.body as CreateDependencyRuleInput,
      req.requestId,
    );
    res.status(201).json({ data: rule });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDependencyRuleService();
    const rule = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: rule });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDependencyRuleService();
    const rule = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateDependencyRuleInput,
      req.requestId,
    );
    res.json({ data: rule });
  },
};
