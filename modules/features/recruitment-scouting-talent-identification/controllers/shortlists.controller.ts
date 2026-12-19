import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getShortlistsService } from "../services/index.ts";
import type {
  CreateShortlistsInput,
  ShortlistsListQuery,
  UpdateShortlistsInput,
} from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
  caller: { userId?: string; permissions?: string[] };
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return {
    clubId: req.clubId,
    actorId: req.auth?.userId,
    caller: { userId: req.auth?.userId, permissions: req.auth?.permissions },
  };
}

export const controller = {

  async list(req: Request, res: Response) {
    const { clubId } = context(req);
        const service = await getShortlistsService();
        const result = await service.list(
          clubId,
          req.query as unknown as ShortlistsListQuery,
        );
        res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getShortlistsService();
        const record = await service.create(
          clubId,
          actorId,
          req.body as CreateShortlistsInput,
          req.requestId,
        );
        res.status(201).json({ data: record });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
        const service = await getShortlistsService();
        const record = await service.get(
          clubId,
          req.params.id as string,
        );
        res.json({ data: record });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getShortlistsService();
        const record = await service.update(
          clubId,
          actorId,
          req.params.id as string,
          req.body as UpdateShortlistsInput,
          req.requestId,
        );
        res.json({ data: record });
  },

  async listTargets(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getShortlistsService();
    const query = req.query as unknown as { position?: string };
    res.json(
      await service.listTargets(clubId, req.params.id as string, {
        position: query.position,
      }),
    );
  },

  async addTarget(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getShortlistsService();
    const { created, record } = await service.addTarget(
      clubId,
      actorId,
      req.params.id as string,
      req.body as { targetId: string; note?: string },
      req.requestId,
    );
    res.status(created ? 201 : 200).json({ data: record });
  },

  async removeTarget(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getShortlistsService();
    await service.removeTarget(
      clubId,
      actorId,
      req.params.id as string,
      req.params.targetId as string,
      req.requestId,
    );
    // Respond via res.json so the audit middleware records the removal.
    res.json({ data: { shortlistId: req.params.id, targetId: req.params.targetId, removed: true } });
  },

  async compare(req: Request, res: Response) {
    const { clubId, caller } = context(req);
    const service = await getShortlistsService();
    const query = req.query as unknown as { targetIds?: string[] };
    res.json(
      await service.compare(clubId, req.params.id as string, query.targetIds, caller),
    );
  },
};
