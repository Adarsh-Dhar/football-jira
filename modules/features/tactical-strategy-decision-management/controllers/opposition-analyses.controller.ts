import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getOppositionAnalysisService } from "../services/index.ts";
import type {
  CreateOppositionAnalysisInput,
  OppositionAnalysisListQuery,
  UpdateOppositionAnalysisInput,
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
    const service = await getOppositionAnalysisService();
    const result = await service.list(
      clubId,
      req.query as unknown as OppositionAnalysisListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getOppositionAnalysisService();
    const analysis = await service.create(
      clubId,
      actorId,
      req.body as CreateOppositionAnalysisInput,
      req.requestId,
    );
    res.status(201).json({ data: analysis });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getOppositionAnalysisService();
    const analysis = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: analysis });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getOppositionAnalysisService();
    const analysis = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateOppositionAnalysisInput,
      req.requestId,
    );
    res.json({ data: analysis });
  },
};
