import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getSystemLinkService } from "../services/index.ts";
import type {
  CreateSystemLinkInput,
  SystemLinkListQuery,
  UpdateSystemLinkInput,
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
    const service = await getSystemLinkService();
    const result = await service.list(
      clubId,
      req.query as unknown as SystemLinkListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSystemLinkService();
    const systemLink = await service.create(
      clubId,
      actorId,
      req.body as CreateSystemLinkInput,
      req.requestId,
    );
    res.status(201).json({ data: systemLink });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getSystemLinkService();
    const systemLink = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: systemLink });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getSystemLinkService();
    const systemLink = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateSystemLinkInput,
      req.requestId,
    );
    res.json({ data: systemLink });
  },
};
