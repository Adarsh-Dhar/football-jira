import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getStaffAssignmentService } from "../services/index.ts";
import type {
  CreateStaffAssignmentInput,
  StaffAssignmentListQuery,
  UpdateStaffAssignmentInput,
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
    const service = await getStaffAssignmentService();
    const result = await service.list(
      clubId,
      req.query as unknown as StaffAssignmentListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getStaffAssignmentService();
    const staffAssignment = await service.create(
      clubId,
      actorId,
      req.body as CreateStaffAssignmentInput,
      req.requestId,
    );
    res.status(201).json({ data: staffAssignment });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getStaffAssignmentService();
    const staffAssignment = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: staffAssignment });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getStaffAssignmentService();
    const staffAssignment = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateStaffAssignmentInput,
    );
    res.json({ data: staffAssignment });
  },
};
