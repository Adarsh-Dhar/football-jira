import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getClearanceRequestService } from "../services/index.ts";
import type {
  CreateClearanceRequestInput,
  ClearanceRequestListQuery,
  UpdateClearanceRequestInput,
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
    const service = await getClearanceRequestService();
    const result = await service.list(
      clubId,
      req.query as unknown as ClearanceRequestListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getClearanceRequestService();
    const clearanceRequest = await service.create(
      clubId,
      actorId,
      req.body as CreateClearanceRequestInput,
      req.requestId,
    );
    res.status(201).json({ data: clearanceRequest });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getClearanceRequestService();
    const clearanceRequest = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: clearanceRequest });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getClearanceRequestService();
    const clearanceRequest = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateClearanceRequestInput,
      req.requestId,
    );
    res.json({ data: clearanceRequest });
  },
  async approve(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getClearanceRequestService();
    const request = await service.approve(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: request });
  },

  async reject(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getClearanceRequestService();
    const request = await service.reject(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: request });
  },
};
