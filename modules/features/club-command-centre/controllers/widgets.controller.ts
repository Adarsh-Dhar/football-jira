import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getWidgetService,
  type CreateWidgetInput,
  type UpdateWidgetInput,
  type WidgetListQuery,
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

const widgetsController = {
  async list(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getWidgetService();
    const result = await service.list(
      clubId,
      req.query as unknown as WidgetListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getWidgetService();
    const widget = await service.create(
      clubId,
      actorId,
      req.body as CreateWidgetInput,
      correlationId,
    );
    res.status(201).json({ data: widget });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getWidgetService();
    const widget = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: widget });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getWidgetService();
    const widget = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateWidgetInput,
      correlationId,
    );
    res.json({ data: widget });
  },
};

export { widgetsController };
export default widgetsController;

// Alias kept for the scaffold route wiring.
export const controller = widgetsController;
