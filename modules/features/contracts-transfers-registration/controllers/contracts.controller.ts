import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getContractService } from "../services/index.ts";
import type {
  CreateContractInput,
  ContractListQuery,
  UpdateContractInput,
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
    const service = await getContractService();
    const result = await service.list(
      clubId,
      req.query as unknown as ContractListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getContractService();
    const contract = await service.create(
      clubId,
      actorId,
      req.body as CreateContractInput,
      req.requestId,
    );
    res.status(201).json({ data: contract });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getContractService();
    const contract = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: contract });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getContractService();
    const contract = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateContractInput,
      req.requestId,
    );
    res.json({ data: contract });
  },

  async approve(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getContractService();
    const contract = await service.approve(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: contract });
  },

  async reject(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getContractService();
    const contract = await service.reject(
      clubId,
      actorId,
      req.params.id as string,
      (req.body as { reason: string }).reason,
      req.requestId,
    );
    res.json({ data: contract });
  },
};
