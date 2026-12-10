import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getEmergencyContactService } from "../services/index.ts";
import type {
  CreateEmergencyContactInput,
  EmergencyContactListQuery,
  UpdateEmergencyContactInput,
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
    const service = await getEmergencyContactService();
    const result = await service.list(
      clubId,
      req.query as unknown as EmergencyContactListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getEmergencyContactService();
    const contact = await service.create(
      clubId,
      actorId,
      req.body as CreateEmergencyContactInput,
      req.requestId,
    );
    res.status(201).json({ data: contact });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getEmergencyContactService();
    const contact = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: contact });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getEmergencyContactService();
    const contact = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateEmergencyContactInput,
    );
    res.json({ data: contact });
  },

};
