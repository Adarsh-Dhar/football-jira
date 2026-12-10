import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getAppointmentService } from "../services/index.ts";
import type {
  CreateAppointmentInput,
  AppointmentListQuery,
  UpdateAppointmentInput,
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
    const service = await getAppointmentService();
    const result = await service.list(
      clubId,
      req.query as unknown as AppointmentListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAppointmentService();
    const appointment = await service.create(
      clubId,
      actorId,
      req.body as CreateAppointmentInput,
      req.requestId,
    );
    res.status(201).json({ data: appointment });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAppointmentService();
    const appointment = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: appointment });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAppointmentService();
    const appointment = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateAppointmentInput,
      req.requestId,
    );
    res.json({ data: appointment });
  },
};
