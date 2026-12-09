import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getCoachService,
} from "../services/index.ts";
import type {
  CoachListQuery,
  CreateCoachInput,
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

export const coachesController = {
  async listCoaches(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getCoachService();
    const result = await service.list(
      clubId,
      req.query as unknown as CoachListQuery,
    );
    res.json(result);
  },

  async createCoach(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCoachService();
    const coach = await service.create(
      clubId,
      actorId,
      req.body as CreateCoachInput,
      req.requestId,
    );
    res.status(201).json({ data: coach });
  },

  async getCoach(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getCoachService();
    const coach = await service.get(
      clubId,
      req.params.coachId as string,
    );
    res.json({ data: coach });
  },

  async updateCoach(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCoachService();
    const coach = await service.update(
      clubId,
      actorId,
      req.params.coachId as string,
      req.body,
    );
    res.json({ data: coach });
  },

  async getAssignedTeams(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getCoachService();
    const teams = await service.getAssignedTeams(
      clubId,
      req.params.coachId as string,
    );
    res.json({ data: teams });
  },

  async addQualification(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCoachService();
    const qualification = await service.addQualification(
      clubId,
      actorId,
      req.params.coachId as string,
      req.body,
      req.requestId,
    );
    res.status(201).json({ data: qualification });
  },

  async updateQualification(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCoachService();
    const qualification = await service.updateQualification(
      clubId,
      actorId,
      req.params.coachId as string,
      req.params.qualificationId as string,
      req.body,
    );
    res.json({ data: qualification });
  },
};
