import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getLoanService } from "../services/index.ts";
import type {
  CreateLoanInput,
  LoanListQuery,
  UpdateLoanInput,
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
    const service = await getLoanService();
    const result = await service.list(
      clubId,
      req.query as unknown as LoanListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getLoanService();
    const loan = await service.create(
      clubId,
      actorId,
      req.body as CreateLoanInput,
      req.requestId,
    );
    res.status(201).json({ data: loan });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getLoanService();
    const loan = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: loan });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getLoanService();
    const loan = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateLoanInput,
      req.requestId,
    );
    res.json({ data: loan });
  },
};
