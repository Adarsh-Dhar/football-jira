import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getDecisionService } from "../services/index.ts";
import type {
  CreateDecisionInput,
  DecisionListQuery,
  UpdateDecisionInput,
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
    const service = await getDecisionService();
    const result = await service.list(
      clubId,
      req.query as unknown as DecisionListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDecisionService();
    const decision = await service.create(
      clubId,
      actorId,
      req.body as CreateDecisionInput,
      req.requestId,
    );
    res.status(201).json({ data: decision });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDecisionService();
    const decision = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: decision });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDecisionService();
    const decision = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateDecisionInput,
      req.requestId,
    );
    res.json({ data: decision });
  },

  async approve(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDecisionService();
    const decision = await service.approve(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: decision });
  },

  async reject(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDecisionService();
    const decision = await service.reject(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: decision });
  },
};
