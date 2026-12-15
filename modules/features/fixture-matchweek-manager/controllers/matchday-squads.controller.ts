import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getMatchdaySquadService } from "../services/index.ts";
import type {
  AssignTeamSheetSlotInput,
  CreateMatchdaySquadInput,
  MatchdaySquadListQuery,
  SaveTeamSheetInput,
  UpdateMatchdaySquadInput,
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
    const service = await getMatchdaySquadService();
    const result = await service.list(
      clubId,
      req.query as unknown as MatchdaySquadListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchdaySquadService();
    const selection = await service.create(
      clubId,
      actorId,
      req.body as CreateMatchdaySquadInput,
      req.requestId,
    );
    res.status(201).json({ data: selection });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getMatchdaySquadService();
    const selection = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: selection });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchdaySquadService();
    const selection = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateMatchdaySquadInput,
    );
    res.json({ data: selection });
  },

  async approve(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchdaySquadService();
    const selection = await service.approve(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: selection });
  },

  async reject(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchdaySquadService();
    const selection = await service.reject(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: selection });
  },

  async getTeamSheet(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getMatchdaySquadService();
    const sheet = await service.getTeamSheet(
      clubId,
      req.query.fixtureId as string,
    );
    res.json({ data: sheet });
  },

  async saveTeamSheet(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchdaySquadService();
    const sheet = await service.saveTeamSheet(
      clubId,
      actorId,
      req.body as SaveTeamSheetInput,
      req.requestId,
    );
    res.json({ data: sheet });
  },

  async assignTeamSheetSlot(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchdaySquadService();
    const result = await service.assignTeamSheetSlot(
      clubId,
      actorId,
      req.params.slot as string,
      req.body as AssignTeamSheetSlotInput,
      req.requestId,
    );
    res.json({ data: result });
  },

  async finalizeTeamSheet(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchdaySquadService();
    const result = await service.finalizeTeamSheet(
      clubId,
      actorId,
      (req.body as { fixtureId: string }).fixtureId,
      req.requestId,
    );
    res.json({ data: result });
  },
};
