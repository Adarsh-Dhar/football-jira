import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getSanctionNotificationsService } from "../services/index.ts";
import type {
  CreateSanctionNotificationsInput,
  SanctionNotificationsListQuery,
  UpdateSanctionNotificationsInput,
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
        const service = await getSanctionNotificationsService();
        const result = await service.list(
          clubId,
          req.query as unknown as SanctionNotificationsListQuery,
        );
        res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getSanctionNotificationsService();
        const record = await service.create(
          clubId,
          actorId,
          req.body as CreateSanctionNotificationsInput,
          req.requestId,
        );
        res.status(201).json({ data: record });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
        const service = await getSanctionNotificationsService();
        const record = await service.get(
          clubId,
          req.params.id as string,
        );
        res.json({ data: record });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getSanctionNotificationsService();
        const record = await service.update(
          clubId,
          actorId,
          req.params.id as string,
          req.body as UpdateSanctionNotificationsInput,
          req.requestId,
        );
        res.json({ data: record });
  },
};
