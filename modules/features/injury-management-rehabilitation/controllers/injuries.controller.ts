import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getInjuryService } from "../services/index.ts";
import type {
  CreateInjuryInput,
  InjuryListQuery,
  UpdateInjuryInput,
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
    const service = await getInjuryService();
    const result = await service.list(
      clubId,
      req.query as unknown as InjuryListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getInjuryService();
    const injury = await service.create(
      clubId,
      actorId,
      req.body as CreateInjuryInput,
      req.requestId,
    );
    res.status(201).json({ data: injury });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getInjuryService();
    const injury = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: injury });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getInjuryService();
    const injury = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateInjuryInput,
    );
    res.json({ data: injury });
  },
};
