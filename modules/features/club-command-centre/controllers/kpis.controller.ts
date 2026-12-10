import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getKpiService,
  type CreateKpiInput,
  type KpiListQuery,
  type UpdateKpiInput,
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

const kpisController = {
  async list(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getKpiService();
    const result = await service.list(
      clubId,
      req.query as unknown as KpiListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getKpiService();
    const kpi = await service.create(
      clubId,
      actorId,
      req.body as CreateKpiInput,
      correlationId,
    );
    res.status(201).json({ data: kpi });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getKpiService();
    const kpi = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: kpi });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getKpiService();
    const kpi = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateKpiInput,
      correlationId,
    );
    res.json({ data: kpi });
  },
};

export { kpisController };
export default kpisController;

// Alias kept for the scaffold route wiring.
export const controller = kpisController;
