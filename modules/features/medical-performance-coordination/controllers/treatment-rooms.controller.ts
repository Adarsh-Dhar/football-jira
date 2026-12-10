import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getTreatmentRoomService } from "../services/index.ts";
import type {
  CreateTreatmentRoomInput,
  TreatmentRoomListQuery,
  UpdateTreatmentRoomInput,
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
    const service = await getTreatmentRoomService();
    const result = await service.list(
      clubId,
      req.query as unknown as TreatmentRoomListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTreatmentRoomService();
    const treatmentRoom = await service.create(
      clubId,
      actorId,
      req.body as CreateTreatmentRoomInput,
      req.requestId,
    );
    res.status(201).json({ data: treatmentRoom });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTreatmentRoomService();
    const treatmentRoom = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: treatmentRoom });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTreatmentRoomService();
    const treatmentRoom = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateTreatmentRoomInput,
      req.requestId,
    );
    res.json({ data: treatmentRoom });
  },
};
