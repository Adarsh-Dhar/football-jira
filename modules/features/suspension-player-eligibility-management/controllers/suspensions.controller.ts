import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getSuspensionService } from "../services/index.ts";
import type {
  CreateSuspensionInput,
  SuspensionListQuery,
  UpdateSuspensionInput,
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
    const service = await getSuspensionService();
    const result = await service.list(
      clubId,
      req.query as unknown as SuspensionListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSuspensionService();
    const suspension = await service.create(
      clubId,
      actorId,
      req.body as CreateSuspensionInput,
      req.requestId,
    );
    res.status(201).json({ data: suspension });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSuspensionService();
    const suspension = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: suspension });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSuspensionService();
    const suspension = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateSuspensionInput,
      req.requestId,
    );
    res.json({ data: suspension });
  },
};
