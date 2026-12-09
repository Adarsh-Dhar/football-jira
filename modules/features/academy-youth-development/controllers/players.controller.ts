import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getPlayerService,
} from "../services/index.ts";
import type {
  CreatePlayerInput,
  PlayerListQuery,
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

export const playersController = {
  async listPlayers(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getPlayerService();
    const result = await service.list(
      clubId,
      req.auth!,
      req.query as unknown as PlayerListQuery,
    );
    res.json(result);
  },

  async createPlayer(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getPlayerService();
    const player = await service.create(
      clubId,
      actorId,
      req.body as CreatePlayerInput,
      req.requestId,
    );
    res.status(201).json({ data: player });
  },

  async getPlayer(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getPlayerService();
    const player = await service.get(
      clubId,
      req.params.playerId as string,
    );
    res.json({ data: player });
  },

  async updatePlayer(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getPlayerService();
    const player = await service.update(
      clubId,
      actorId,
      req.params.playerId as string,
      req.body,
    );
    res.json({ data: player });
  },

  async updatePlayerStatus(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const body = req.body as {
      status: string;
      reason?: string;
    };
    const service = await getPlayerService();
    const player = await service.updateStatus(
      clubId,
      actorId,
      req.params.playerId as string,
      body.status,
      body.reason,
    );
    res.json({ data: player });
  },

  async getPlayerTeams(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getPlayerService();
    const teams = await service.getTeams(
      clubId,
      req.params.playerId as string,
    );
    res.json({ data: teams });
  },

  async getPlayerHistory(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getPlayerService();
    const history = await service.getHistory(
      clubId,
      req.params.playerId as string,
    );
    res.json({ data: history });
  },

  async getPlayerDevelopment(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getPlayerService();
    const development = await service.getDevelopment(
      clubId,
      req.params.playerId as string,
    );
    res.json({ data: development });
  },
};
