import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getCalendarEventService,
  type CalendarEventListQuery,
  type CreateCalendarEventInput,
  type UpdateCalendarEventInput,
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

const calendarEventsController = {
  async list(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getCalendarEventService();
    const result = await service.list(
      clubId,
      req.query as unknown as CalendarEventListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getCalendarEventService();
    const event = await service.create(
      clubId,
      actorId,
      req.body as CreateCalendarEventInput,
      correlationId,
    );
    res.status(201).json({ data: event });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getCalendarEventService();
    const event = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: event });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getCalendarEventService();
    const event = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateCalendarEventInput,
      correlationId,
    );
    res.json({ data: event });
  },
};

export { calendarEventsController };
export default calendarEventsController;

// Alias kept for the scaffold route wiring.
export const controller = calendarEventsController;
