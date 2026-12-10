import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getFormationService } from "../services/index.ts";
import type {
  CreateFormationInput,
  FormationListQuery,
  UpdateFormationInput,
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
    const service = await getFormationService();
    const result = await service.list(
      clubId,
      req.query as unknown as FormationListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getFormationService();
    const formation = await service.create(
      clubId,
      actorId,
      req.body as CreateFormationInput,
      req.requestId,
    );
    res.status(201).json({ data: formation });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getFormationService();
    const formation = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: formation });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getFormationService();
    const formation = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateFormationInput,
      req.requestId,
    );
    res.json({ data: formation });
  },
};
