import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getScoutObservationsService } from "../services/index.ts";
import type {
  CreateObservationInput,
  ScoutObservationsListQuery,
  UpdateObservationInput,
} from "../services/index.ts";
import type { ScoutingCaller } from "../services/scouting-assignments.service.ts";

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
    const service = await getScoutObservationsService();
    const result = await service.list(
      clubId,
      req.query as unknown as ScoutObservationsListQuery,
      caller,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId, caller } = context(req);
    const service = await getScoutObservationsService();
    const record = await service.create(
      clubId,
      actorId,
      req.body as CreateObservationInput,
      req.requestId,
      caller,
    );
    res.status(201).json({ data: record });
  },

  async get(req: Request, res: Response) {
    const { clubId, caller } = context(req);
    const service = await getScoutObservationsService();
    const record = await service.get(
      clubId,
      req.params.id as string,
      caller,
    );
    res.json({ data: record });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId, caller } = context(req);
    const service = await getScoutObservationsService();
    const record = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateObservationInput,
      req.requestId,
      caller,
    );
    res.json({ data: record });
  },

  async remove(req: Request, res: Response) {
    const { clubId, actorId, caller } = context(req);
    const service = await getScoutObservationsService();
    const result = await service.remove(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
      caller,
    );
    res.json(result);
  },

  async listForVideo(req: Request, res: Response) {
    const { clubId, caller } = context(req);
    const service = await getScoutObservationsService();
    const result = await service.listForVideo(
      clubId,
      req.params.videoId as string,
      caller,
    );
    res.json(result);
  },

  async listForTarget(req: Request, res: Response) {
    const { clubId, caller } = context(req);
    const service = await getScoutObservationsService();
    const result = await service.listForTarget(
      clubId,
      req.params.targetId as string,
      caller,
    );
    res.json(result);
  },
};
