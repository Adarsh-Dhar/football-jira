import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getSuggestionsService } from "../services/index.ts";
import type {
  CreateSuggestionsInput,
  GenerateSuggestionsInput,
  SuggestionsListQuery,
  UpdateSuggestionsInput,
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
        const service = await getSuggestionsService();
        const result = await service.list(
          clubId,
          req.query as unknown as SuggestionsListQuery,
        );
        res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getSuggestionsService();
        const record = await service.create(
          clubId,
          actorId,
          req.body as CreateSuggestionsInput,
          req.requestId,
        );
        res.status(201).json({ data: record });
  },

  async generate(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getSuggestionsService();
        const records = await service.generate(
          clubId,
          actorId,
          req.body as GenerateSuggestionsInput,
          req.requestId,
        );
        res.status(201).json({ data: records });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
        const service = await getSuggestionsService();
        const record = await service.get(
          clubId,
          req.params.id as string,
        );
        res.json({ data: record });
  },

  async evidence(req: Request, res: Response) {
    const { clubId } = context(req);
        const service = await getSuggestionsService();
        const result = await service.evidence(
          clubId,
          req.params.id as string,
        );
        res.json(result);
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getSuggestionsService();
        const record = await service.update(
          clubId,
          actorId,
          req.params.id as string,
          req.body as UpdateSuggestionsInput,
          req.requestId,
        );
        res.json({ data: record });
  },

  async accept(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getSuggestionsService();
        const record = await service.accept(
          clubId,
          actorId,
          req.params.id as string,
          req.requestId,
        );
        res.json({ data: record });
  },

  async reject(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getSuggestionsService();
        const record = await service.reject(
          clubId,
          actorId,
          req.params.id as string,
          req.requestId,
        );
        res.json({ data: record });
  },
};
