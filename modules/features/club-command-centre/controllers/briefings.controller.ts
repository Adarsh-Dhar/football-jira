import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getBriefingService,
  type BriefingListQuery,
  type CreateBriefingInput,
  type UpdateBriefingInput,
} from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
  correlationId?: string;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return {
    clubId: req.clubId,
    actorId: req.auth?.userId,
    correlationId: req.requestId,
  };
}

const briefingsController = {
  async list(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getBriefingService();
    const result = await service.list(
      clubId,
      req.query as unknown as BriefingListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getBriefingService();
    const briefing = await service.create(
      clubId,
      actorId,
      req.body as CreateBriefingInput,
      correlationId,
    );
    res.status(201).json({ data: briefing });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getBriefingService();
    const briefing = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: briefing });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getBriefingService();
    const briefing = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateBriefingInput,
      correlationId,
    );
    res.json({ data: briefing });
  },
};

export { briefingsController };
export default briefingsController;

// Alias kept for the scaffold route wiring.
export const controller = briefingsController;
