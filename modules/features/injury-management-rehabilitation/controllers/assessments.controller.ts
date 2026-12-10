import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getAssessmentService } from "../services/index.ts";
import type {
  CreateAssessmentInput,
  AssessmentListQuery,
  UpdateAssessmentInput,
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
    const service = await getAssessmentService();
    const result = await service.list(
      clubId,
      req.query as unknown as AssessmentListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAssessmentService();
    const assessment = await service.create(
      clubId,
      actorId,
      req.body as CreateAssessmentInput,
      req.requestId,
    );
    res.status(201).json({ data: assessment });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAssessmentService();
    const assessment = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: assessment });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAssessmentService();
    const assessment = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateAssessmentInput,
    );
    res.json({ data: assessment });
  },
};
