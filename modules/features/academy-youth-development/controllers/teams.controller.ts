import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getTeamService,
} from "../services/index.ts";
import type {
  CreateTeamInput,
  TeamListQuery,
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

export const teamsController = {
  async listTeams(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTeamService();
    const result = await service.list(
      clubId,
      req.query as unknown as TeamListQuery,
    );
    res.json(result);
  },

  async createTeam(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTeamService();
    const team = await service.create(
      clubId,
      actorId,
      req.body as CreateTeamInput,
      req.requestId,
    );
    res.status(201).json({ data: team });
  },

  async getTeam(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTeamService();
    const team = await service.get(
      clubId,
      req.params.teamId as string,
    );
    res.json({ data: team });
  },

  async updateTeam(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTeamService();
    const team = await service.update(
      clubId,
      actorId,
      req.params.teamId as string,
      req.body,
    );
    res.json({ data: team });
  },

  async assignPlayer(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const body = req.body as {
      playerId: string;
      squadCategory?: string;
    };
    const service = await getTeamService();
    const membership = await service.assignPlayer(
      clubId,
      actorId,
      req.params.teamId as string,
      body.playerId,
      undefined,
      req.requestId,
    );
    res.status(201).json({ data: membership });
  },

  async removePlayer(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTeamService();
    const result = await service.removePlayer(
      clubId,
      actorId,
      req.params.teamId as string,
      req.params.playerId as string,
      req.requestId,
    );
    res.json({ data: result });
  },

  async assignCoach(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const body = req.body as {
      coachId: string;
      role?: string;
    };
    const service = await getTeamService();
    const assignment = await service.assignCoach(
      clubId,
      actorId,
      req.params.teamId as string,
      body.coachId,
      body.role,
      req.requestId,
    );
    res.status(201).json({ data: assignment });
  },

  async removeCoach(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTeamService();
    const result = await service.removeCoach(
      clubId,
      actorId,
      req.params.teamId as string,
      req.params.coachId as string,
      req.requestId,
    );
    res.json({ data: result });
  },

  async getRoster(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTeamService();
    const roster = await service.getRoster(
      clubId,
      req.params.teamId as string,
    );
    res.json({ data: roster });
  },

  async getTeamHistory(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTeamService();
    const history = await service.getTeamHistory(
      clubId,
      req.params.teamId as string,
    );
    res.json({ data: history });
  },
};
