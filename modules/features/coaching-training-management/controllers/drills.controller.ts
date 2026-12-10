import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getDrillService,
} from "../services/index.ts";
import type {
  DrillListQuery,
  CreateDrillInput,
  UpdateDrillInput,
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
    const service = await getDrillService();
    const result = await service.list(
      clubId,
      req.query as unknown as DrillListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDrillService();
    const drill = await service.create(
      clubId,
      actorId,
      req.body as CreateDrillInput,
      req.requestId,
    );
    res.status(201).json({ data: drill });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDrillService();
    const drill = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: drill });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDrillService();
    const drill = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateDrillInput,
    );
    res.json({ data: drill });
  },
};
