import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getAcademyEventService,
  type CreateEventInput,
  type EventListQuery,
  type RegisterParticipantInput,
  type UpdateEventInput,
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

const eventsController = {
  async listCamps(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAcademyEventService();
    const result = await service.listByType(
      clubId,
      "camp",
      req.query as unknown as EventListQuery,
    );
    res.json(result);
  },

  async createCamp(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getAcademyEventService();
    const event = await service.create(
      clubId,
      actorId,
      { ...(req.body as CreateEventInput), type: "camp" },
      correlationId,
    );
    res.status(201).json({ data: event });
  },

  async listTournaments(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAcademyEventService();
    const result = await service.listByType(
      clubId,
      "tournament",
      req.query as unknown as EventListQuery,
    );
    res.json(result);
  },

  async createTournament(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getAcademyEventService();
    const event = await service.create(
      clubId,
      actorId,
      { ...(req.body as CreateEventInput), type: "tournament" },
      correlationId,
    );
    res.status(201).json({ data: event });
  },

  async listParentMeetings(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAcademyEventService();
    const result = await service.listByType(
      clubId,
      "parent_meeting",
      req.query as unknown as EventListQuery,
    );
    res.json(result);
  },

  async createParentMeeting(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getAcademyEventService();
    const event = await service.create(
      clubId,
      actorId,
      {
        ...(req.body as CreateEventInput),
        type: "parent_meeting",
      },
      correlationId,
    );
    res.status(201).json({ data: event });
  },

  async listDevelopmentEvents(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAcademyEventService();
    const result = await service.listByType(
      clubId,
      "development",
      req.query as unknown as EventListQuery,
    );
    res.json(result);
  },

  async createDevelopmentEvent(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getAcademyEventService();
    const event = await service.create(
      clubId,
      actorId,
      {
        ...(req.body as CreateEventInput),
        type: "development",
      },
      correlationId,
    );
    res.status(201).json({ data: event });
  },

  async listEvents(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAcademyEventService();
    const result = await service.list(
      clubId,
      req.query as unknown as EventListQuery,
    );
    res.json(result);
  },

  async createEvent(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getAcademyEventService();
    const event = await service.create(
      clubId,
      actorId,
      req.body as CreateEventInput,
      correlationId,
    );
    res.status(201).json({ data: event });
  },

  async getEvent(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAcademyEventService();
    const event = await service.get(
      clubId,
      req.params.eventId as string,
    );
    res.json({ data: event });
  },

  async updateEvent(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAcademyEventService();
    const event = await service.update(
      clubId,
      actorId,
      req.params.eventId as string,
      req.body as UpdateEventInput,
    );
    res.json({ data: event });
  },

  async cancelEvent(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getAcademyEventService();
    const event = await service.cancel(
      clubId,
      actorId,
      req.params.eventId as string,
      (req.body as { reason?: string }).reason,
      correlationId,
    );
    res.json({ data: event });
  },

  async registerParticipant(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getAcademyEventService();
    const participant = await service.registerParticipant(
      clubId,
      actorId,
      req.params.eventId as string,
      req.body as RegisterParticipantInput,
      correlationId,
    );
    res.status(201).json({ data: participant });
  },

  async removeParticipant(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getAcademyEventService();
    const result = await service.removeParticipant(
      clubId,
      actorId,
      req.params.eventId as string,
      req.params.participantId as string,
      correlationId,
    );
    res.json({ data: result });
  },
};

export { eventsController };
export default eventsController;
