import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getEvaluationTemplatesService } from "../services/index.ts";
import type {
  CreateEvaluationTemplateInput,
  EvaluationTemplatesListQuery,
  ScoutingCaller,
  UpdateEvaluationTemplateInput,
} from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
  caller: ScoutingCaller;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return {
    clubId: req.clubId,
    actorId: req.auth?.userId,
    caller: {
      userId: req.auth?.userId,
      permissions: req.auth?.permissions,
    },
  };
}

export const controller = {
  async list(req: Request, res: Response) {
    const { clubId, caller } = context(req);
    const service = await getEvaluationTemplatesService();
    const result = await service.list(
      clubId,
      req.query as unknown as EvaluationTemplatesListQuery,
      caller,
    );
    res.json(result);
  },

  async get(req: Request, res: Response) {
    const { clubId, caller } = context(req);
    const service = await getEvaluationTemplatesService();
    const entity = await service.get(
      clubId,
      req.params.id as string,
      caller,
    );
    res.json({ data: entity });
  },

  async resolveForPosition(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getEvaluationTemplatesService();
    const entity = await service.resolveForPosition(
      clubId,
      req.query.position as string | undefined,
    );
    res.json({ data: entity });
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId, caller } = context(req);
    const service = await getEvaluationTemplatesService();
    const entity = await service.create(
      clubId,
      actorId,
      req.body as CreateEvaluationTemplateInput,
      caller,
    );
    res.status(201).json({ data: entity });
  },

  async update(req: Request, res: Response) {
    const { clubId, caller } = context(req);
    const service = await getEvaluationTemplatesService();
    const entity = await service.update(
      clubId,
      req.params.id as string,
      req.body as UpdateEvaluationTemplateInput,
      caller,
    );
    res.json({ data: entity });
  },

  async activate(req: Request, res: Response) {
    const { clubId, caller } = context(req);
    const service = await getEvaluationTemplatesService();
    const entity = await service.activate(
      clubId,
      req.params.id as string,
      caller,
    );
    res.json({ data: entity });
  },
};
