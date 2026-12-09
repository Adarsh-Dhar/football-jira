import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getTrainingSessionService,
} from "../services/index.ts";
import type {
  CreateSessionInput,
  SessionListQuery,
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

export const trainingSessionsController = {
  async listSessions(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTrainingSessionService();
    const result = await service.list(
      clubId,
      req.query as unknown as SessionListQuery,
    );
    res.json(result);
  },

  async createSession(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrainingSessionService();
    const session = await service.create(
      clubId,
      actorId,
      req.body as CreateSessionInput,
      req.requestId,
    );
    res.status(201).json({ data: session });
  },

  async getSession(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTrainingSessionService();
    const session = await service.get(
      clubId,
      req.params.sessionId as string,
    );
    res.json({ data: session });
  },

  async updateSession(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrainingSessionService();
    const session = await service.update(
      clubId,
      actorId,
      req.params.sessionId as string,
      req.body,
    );
    res.json({ data: session });
  },

  async cancelSession(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const body = req.body as { reason?: string };
    const service = await getTrainingSessionService();
    const session = await service.cancel(
      clubId,
      actorId,
      req.params.sessionId as string,
      body.reason,
      req.requestId,
    );
    res.json({ data: session });
  },

  async assignCoaches(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const body = req.body as { coachIds: string[] };
    const service = await getTrainingSessionService();
    const coaches = await service.assignCoaches(
      clubId,
      actorId,
      req.params.sessionId as string,
      body.coachIds,
    );
    res.json({ data: coaches });
  },

  async getParticipants(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTrainingSessionService();
    const participants = await service.getParticipants(
      clubId,
      req.params.sessionId as string,
    );
    res.json({ data: participants });
  },

  async completeSession(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrainingSessionService();
    const session = await service.complete(
      clubId,
      actorId,
      req.params.sessionId as string,
      req.requestId,
    );
    res.json({ data: session });
  },
};
