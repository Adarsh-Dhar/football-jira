import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getRenewalService } from "../services/index.ts";
import type {
  CreateRenewalInput,
  RenewalListQuery,
  UpdateRenewalInput,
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
    const service = await getRenewalService();
    const result = await service.list(
      clubId,
      req.query as unknown as RenewalListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRenewalService();
    const renewal = await service.create(
      clubId,
      actorId,
      req.body as CreateRenewalInput,
      req.requestId,
    );
    res.status(201).json({ data: renewal });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getRenewalService();
    const renewal = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: renewal });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRenewalService();
    const renewal = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateRenewalInput,
      req.requestId,
    );
    res.json({ data: renewal });
  },
};
