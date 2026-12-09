import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getGuardianService } from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return { clubId: req.clubId, actorId: req.auth?.userId };
}

export const guardiansController = {
  async listGuardians(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getGuardianService();
    const result = await service.list(clubId, req.query);
    res.json(result);
  },

  async createGuardian(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getGuardianService();
    const guardian = await service.create(
      clubId,
      actorId,
      req.body,
    );
    res.status(201).json({ data: guardian });
  },

  async getGuardian(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getGuardianService();
    const guardian = await service.get(
      clubId,
      req.params.guardianId as string,
    );
    res.json({ data: guardian });
  },

  async updateGuardian(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getGuardianService();
    const guardian = await service.update(
      clubId,
      actorId,
      req.params.guardianId as string,
      req.body,
    );
    res.json({ data: guardian });
  },

  async linkGuardianToPlayer(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getGuardianService();
    const link = await service.linkToPlayer(
      clubId,
      actorId,
      req.params.guardianId as string,
      req.body,
    );
    res.status(201).json({ data: link });
  },

  async unlinkGuardianFromPlayer(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getGuardianService();
    const result = await service.unlinkFromPlayer(
      clubId,
      actorId,
      req.params.guardianId as string,
      req.params.playerId as string,
    );
    res.json({ data: result });
  },

  async getGuardianPlayers(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getGuardianService();
    const players = await service.getPlayers(
      clubId,
      req.params.guardianId as string,
    );
    res.json({ data: players });
  },

  async registerDevice(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getGuardianService();
    const device = await service.registerDevice(
      clubId,
      req.params.guardianId as string,
      req.body,
    );
    res.status(201).json({ data: device });
  },

  async updateContactPreferences(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const body = req.body as {
      contactPermissions: string[];
    };
    const playerId = req.query.playerId as string | undefined;
    const service = await getGuardianService();
    const link = await service.updateContactPreferences(
      clubId,
      actorId,
      req.params.guardianId as string,
      playerId,
      body.contactPermissions,
    );
    res.json({ data: link });
  },
};
