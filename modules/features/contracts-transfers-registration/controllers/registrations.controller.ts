import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getRegistrationService } from "../services/index.ts";
import type {
  CreateRegistrationInput,
  RegistrationListQuery,
  UpdateRegistrationInput,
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
    const service = await getRegistrationService();
    const result = await service.list(
      clubId,
      req.query as unknown as RegistrationListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRegistrationService();
    const registration = await service.create(
      clubId,
      actorId,
      req.body as CreateRegistrationInput,
      req.requestId,
    );
    res.status(201).json({ data: registration });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getRegistrationService();
    const registration = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: registration });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRegistrationService();
    const registration = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateRegistrationInput,
      req.requestId,
    );
    res.json({ data: registration });
  },

  async submit(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRegistrationService();
    const registration = await service.submit(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: registration });
  },
};
