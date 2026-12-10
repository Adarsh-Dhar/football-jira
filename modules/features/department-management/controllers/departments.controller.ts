import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getDepartmentService,
} from "../services/index.ts";
import type {
  CreateDepartmentInput,
  DepartmentListQuery,
  UpdateDepartmentInput,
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
    const service = await getDepartmentService();
    const result = await service.list(
      clubId,
      req.query as unknown as DepartmentListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDepartmentService();
    const department = await service.create(
      clubId,
      actorId,
      req.body as CreateDepartmentInput,
      req.requestId,
    );
    res.status(201).json({ data: department });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDepartmentService();
    const department = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: department });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDepartmentService();
    const department = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateDepartmentInput,
      req.requestId,
    );
    res.json({ data: department });
  },
};
