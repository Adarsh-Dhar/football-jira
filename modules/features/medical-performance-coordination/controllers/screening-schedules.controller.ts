import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getScreeningScheduleService } from "../services/index.ts";
import type {
  CreateScreeningScheduleInput,
  ScreeningScheduleListQuery,
  UpdateScreeningScheduleInput,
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
    const service = await getScreeningScheduleService();
    const result = await service.list(
      clubId,
      req.query as unknown as ScreeningScheduleListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getScreeningScheduleService();
    const screeningSchedule = await service.create(
      clubId,
      actorId,
      req.body as CreateScreeningScheduleInput,
      req.requestId,
    );
    res.status(201).json({ data: screeningSchedule });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getScreeningScheduleService();
    const screeningSchedule = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: screeningSchedule });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getScreeningScheduleService();
    const screeningSchedule = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateScreeningScheduleInput,
      req.requestId,
    );
    res.json({ data: screeningSchedule });
  },
};
