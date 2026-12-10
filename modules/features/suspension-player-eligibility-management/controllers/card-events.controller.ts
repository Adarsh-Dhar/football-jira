import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getCardEventService } from "../services/index.ts";
import type {
  CardEventListQuery,
  CreateCardEventInput,
  UpdateCardEventInput,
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
    const service = await getCardEventService();
    const result = await service.list(
      clubId,
      req.query as unknown as CardEventListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCardEventService();
    const cardEvent = await service.create(
      clubId,
      actorId,
      req.body as CreateCardEventInput,
      req.requestId,
    );
    res.status(201).json({ data: cardEvent });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getCardEventService();
    const cardEvent = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: cardEvent });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCardEventService();
    const cardEvent = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateCardEventInput,
      req.requestId,
    );
    res.json({ data: cardEvent });
  },
};
