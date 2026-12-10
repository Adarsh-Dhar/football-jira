import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getStaffRosterService } from "../services/index.ts";
import type {
  CreateStaffRosterInput,
  StaffRosterListQuery,
  UpdateStaffRosterInput,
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
    const service = await getStaffRosterService();
    const result = await service.list(
      clubId,
      req.query as unknown as StaffRosterListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getStaffRosterService();
    const staffRoster = await service.create(
      clubId,
      actorId,
      req.body as CreateStaffRosterInput,
      req.requestId,
    );
    res.status(201).json({ data: staffRoster });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getStaffRosterService();
    const staffRoster = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: staffRoster });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getStaffRosterService();
    const staffRoster = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateStaffRosterInput,
      req.requestId,
    );
    res.json({ data: staffRoster });
  },
};
