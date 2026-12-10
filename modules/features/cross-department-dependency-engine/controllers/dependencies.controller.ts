import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getDependencyService } from "../services/index.ts";
import type {
  CreateDependencyInput,
  DependencyListQuery,
  UpdateDependencyInput,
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
    const service = await getDependencyService();
    const result = await service.list(
      clubId,
      req.query as unknown as DependencyListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDependencyService();
    const dependency = await service.create(
      clubId,
      actorId,
      req.body as CreateDependencyInput,
      req.requestId,
    );
    res.status(201).json({ data: dependency });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDependencyService();
    const dependency = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: dependency });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDependencyService();
    const dependency = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateDependencyInput,
      req.requestId,
    );
    res.json({ data: dependency });
  },

  async resolve(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDependencyService();
    const dependency = await service.resolve(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: dependency });
  },
};
