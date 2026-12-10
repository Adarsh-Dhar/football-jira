import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getScoutingAssignmentsService } from "../services/index.ts";
import type {
  CreateScoutingAssignmentsInput,
  ScoutingAssignmentsListQuery,
  UpdateScoutingAssignmentsInput,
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
        const service = await getScoutingAssignmentsService();
        const result = await service.list(
          clubId,
          req.query as unknown as ScoutingAssignmentsListQuery,
        );
        res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getScoutingAssignmentsService();
        const record = await service.create(
          clubId,
          actorId,
          req.body as CreateScoutingAssignmentsInput,
          req.requestId,
        );
        res.status(201).json({ data: record });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
        const service = await getScoutingAssignmentsService();
        const record = await service.get(
          clubId,
          req.params.id as string,
        );
        res.json({ data: record });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getScoutingAssignmentsService();
        const record = await service.update(
          clubId,
          actorId,
          req.params.id as string,
          req.body as UpdateScoutingAssignmentsInput,
          req.requestId,
        );
        res.json({ data: record });
  },

  async complete(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getScoutingAssignmentsService();
        const record = await service.complete(
          clubId,
          actorId,
          req.params.id as string,
          req.requestId,
        );
        res.json({ data: record });
  },
};
