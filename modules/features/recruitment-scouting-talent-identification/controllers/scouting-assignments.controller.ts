import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getScoutingAssignmentsService } from "../services/index.ts";
import type {
  CreateScoutingAssignmentsInput,
  ScoutingAssignmentsListQuery,
  ScoutingCaller,
  UpdateScoutingAssignmentsInput,
} from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
  caller: ScoutingCaller;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return {
    clubId: req.clubId,
    actorId: req.auth?.userId,
    caller: {
      userId: req.auth?.userId,
      permissions: req.auth?.permissions,
    },
  };
}

export const controller = {

  async list(req: Request, res: Response) {
    const { clubId, caller } = context(req);
        const service = await getScoutingAssignmentsService();
        const result = await service.list(
          clubId,
          req.query as unknown as ScoutingAssignmentsListQuery,
          caller,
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
    const { clubId, caller } = context(req);
        const service = await getScoutingAssignmentsService();
        const record = await service.get(
          clubId,
          req.params.id as string,
          caller,
        );
        res.json({ data: record });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId, caller } = context(req);
        const service = await getScoutingAssignmentsService();
        const record = await service.update(
          clubId,
          actorId,
          req.params.id as string,
          req.body as UpdateScoutingAssignmentsInput,
          req.requestId,
          caller,
        );
        res.json({ data: record });
  },

  async start(req: Request, res: Response) {
    const { clubId, actorId, caller } = context(req);
        const service = await getScoutingAssignmentsService();
        const record = await service.start(
          clubId,
          actorId,
          req.params.id as string,
          req.requestId,
          caller,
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
