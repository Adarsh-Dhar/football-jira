import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getMatchweekSignoffService } from "../services/index.ts";
import type {
  MatchweekSignoffListQuery,
  UpsertMatchweekSignoffInput,
} from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
  permissions?: string[];
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return {
    clubId: req.clubId,
    actorId: req.auth?.userId,
    permissions: req.auth?.permissions,
  };
}

export const controller = {
  async list(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getMatchweekSignoffService();
    const result = await service.list(
      clubId,
      req.query as unknown as MatchweekSignoffListQuery,
    );
    res.json(result);
  },

  async upsert(req: Request, res: Response) {
    const { clubId, actorId, permissions } = context(req);
    const service = await getMatchweekSignoffService();
    const signoff = await service.upsert(
      clubId,
      actorId,
      permissions,
      req.body as UpsertMatchweekSignoffInput,
    );
    res.json({ data: signoff });
  },
};
