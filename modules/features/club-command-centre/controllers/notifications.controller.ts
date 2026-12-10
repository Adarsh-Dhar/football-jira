import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getNotificationService,
  type CreateNotificationInput,
  type NotificationListQuery,
  type UpdateNotificationInput,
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

const notificationsController = {
  async list(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getNotificationService();
    const result = await service.list(
      clubId,
      req.query as unknown as NotificationListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getNotificationService();
    const notification = await service.create(
      clubId,
      actorId,
      req.body as CreateNotificationInput,
      correlationId,
    );
    res.status(201).json({ data: notification });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getNotificationService();
    const notification = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: notification });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getNotificationService();
    const notification = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateNotificationInput,
      correlationId,
    );
    res.json({ data: notification });
  },
};

export { notificationsController };
export default notificationsController;

// Alias kept for the scaffold route wiring.
export const controller = notificationsController;
