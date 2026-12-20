import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getExternalPlayerDataService } from "../services/index.ts";
import type { ExternalPlayerSearchParams } from "../services/external-player-data.service.ts";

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
  async providerStatus(_req: Request, res: Response) {
    const service = await getExternalPlayerDataService();
    res.json({ data: await service.providerStatus() });
  },

  async search(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getExternalPlayerDataService();
    const result = await service.search(
      clubId,
      req.query as unknown as ExternalPlayerSearchParams,
    );
    res.json(result);
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getExternalPlayerDataService();
    const record = await service.getPlayer(
      clubId,
      req.params.providerPlayerId as string,
    );
    res.json({ data: record });
  },

  async statistics(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getExternalPlayerDataService();
    const result = await service.getStatistics(
      clubId,
      req.params.providerPlayerId as string,
      req.query as { league?: number; season?: number },
    );
    res.json({ data: result });
  },

  async importExternal(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getExternalPlayerDataService();
    const body = req.body as {
      providerPlayerId: string;
      provider?: string;
    };
    const result = await service.importExternal(
      clubId,
      actorId,
      body,
      req.requestId,
    );
    res.status(result.alreadyImported ? 200 : 201).json({ data: result });
  },
};
