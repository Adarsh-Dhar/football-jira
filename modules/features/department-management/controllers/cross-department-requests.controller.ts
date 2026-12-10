import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getCrossDepartmentRequestService } from "../services/index.ts";
import type {
  CreateCrossDepartmentRequestInput,
  CrossDepartmentRequestListQuery,
  UpdateCrossDepartmentRequestInput,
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
    const service = await getCrossDepartmentRequestService();
    const result = await service.list(
      clubId,
      req.query as unknown as CrossDepartmentRequestListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCrossDepartmentRequestService();
    const request = await service.create(
      clubId,
      actorId,
      req.body as CreateCrossDepartmentRequestInput,
      req.requestId,
    );
    res.status(201).json({ data: request });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getCrossDepartmentRequestService();
    const request = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: request });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCrossDepartmentRequestService();
    const request = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateCrossDepartmentRequestInput,
      req.requestId,
    );
    res.json({ data: request });
  },
};
