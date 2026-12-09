import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getAssessmentService,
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

export const assessmentsController = {
  async listAssessments(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAssessmentService();
    const result = await service.list(
      clubId,
      req.query as {
        playerId?: string;
        category?: string;
        status?: string;
        from?: string;
        to?: string;
        page?: number;
        limit?: number;
      },
    );
    res.json(result);
  },

  async createAssessment(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAssessmentService();
    const assessment = await service.create(
      clubId,
      actorId,
      req.body,
      req.requestId,
    );
    res.status(201).json({ data: assessment });
  },

  async getAssessment(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAssessmentService();
    const assessment = await service.get(
      clubId,
      req.params.assessmentId as string,
    );
    res.json({ data: assessment });
  },

  async updateAssessment(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAssessmentService();
    const assessment = await service.update(
      clubId,
      actorId,
      req.params.assessmentId as string,
      req.body,
    );
    res.json({ data: assessment });
  },

  async getPlayerHistory(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAssessmentService();
    const history = await service.getPlayerHistory(
      clubId,
      req.params.playerId as string,
    );
    res.json({ data: history });
  },

  async compareResults(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAssessmentService();
    const result = await service.compare(clubId, {
      category: req.query.category as string | undefined,
      from: req.query.from as string | undefined,
      to: req.query.to as string | undefined,
      page: req.query.page
        ? Number(req.query.page)
        : undefined,
      limit: req.query.limit
        ? Number(req.query.limit)
        : undefined,
    });
    res.json(result);
  },

  async listTemplates(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAssessmentService();
    const templates = await service.listTemplates(
      clubId,
      req.query.category as string | undefined,
    );
    res.json({ data: templates });
  },

  async createTemplate(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAssessmentService();
    const template = await service.createTemplate(
      clubId,
      actorId,
      req.body,
      req.requestId,
    );
    res.status(201).json({ data: template });
  },

  async recordCategoryAssessment(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAssessmentService();
    const assessment = await service.recordCategoryAssessment(
      clubId,
      actorId,
      req.params.playerId as string,
      req.params.category as string,
      req.body,
      req.requestId,
    );
    res.status(201).json({ data: assessment });
  },
};
