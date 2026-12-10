import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getWorkPermitService } from "../services/index.ts";
import type {
  CreateWorkPermitInput,
  WorkPermitListQuery,
  UpdateWorkPermitInput,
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
    const service = await getWorkPermitService();
    const result = await service.list(
      clubId,
      req.query as unknown as WorkPermitListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getWorkPermitService();
    const workPermit = await service.create(
      clubId,
      actorId,
      req.body as CreateWorkPermitInput,
      req.requestId,
    );
    res.status(201).json({ data: workPermit });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getWorkPermitService();
    const workPermit = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: workPermit });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getWorkPermitService();
    const workPermit = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateWorkPermitInput,
      req.requestId,
    );
    res.json({ data: workPermit });
  },
};
