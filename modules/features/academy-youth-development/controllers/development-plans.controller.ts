import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getDevelopmentService,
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

export const developmentPlansController = {
  async listPlans(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDevelopmentService();
    const result = await service.listPlans(
      clubId,
      req.query as {
        playerId?: string;
        status?: string;
        page?: number;
        limit?: number;
      },
    );
    res.json(result);
  },

  async createPlan(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDevelopmentService();
    const plan = await service.createPlan(
      clubId,
      actorId,
      req.body,
      req.requestId,
    );
    res.status(201).json({ data: plan });
  },

  async getPlan(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDevelopmentService();
    const plan = await service.getPlan(
      clubId,
      req.params.planId as string,
    );
    res.json({ data: plan });
  },

  async updatePlan(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDevelopmentService();
    const plan = await service.updatePlan(
      clubId,
      actorId,
      req.params.planId as string,
      req.body,
    );
    res.json({ data: plan });
  },

  async addGoal(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDevelopmentService();
    const goal = await service.addGoal(
      clubId,
      actorId,
      req.params.planId as string,
      req.body,
      req.requestId,
    );
    res.status(201).json({ data: goal });
  },

  async updateGoal(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDevelopmentService();
    const goal = await service.updateGoal(
      clubId,
      actorId,
      req.params.planId as string,
      req.params.goalId as string,
      req.body,
    );
    res.json({ data: goal });
  },

  async completeGoal(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const body = req.body as { outcome?: string };
    const service = await getDevelopmentService();
    const goal = await service.completeGoal(
      clubId,
      actorId,
      req.params.planId as string,
      req.params.goalId as string,
      body.outcome,
    );
    res.json({ data: goal });
  },

  async scheduleReview(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDevelopmentService();
    const review = await service.scheduleReview(
      clubId,
      actorId,
      req.params.planId as string,
      req.body,
      req.requestId,
    );
    res.status(201).json({ data: review });
  },

  async recordFeedback(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDevelopmentService();
    const review = await service.recordFeedback(
      clubId,
      actorId,
      req.params.planId as string,
      req.body,
      req.requestId,
    );
    res.status(201).json({ data: review });
  },

  async getHistory(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDevelopmentService();
    const history = await service.getHistory(
      clubId,
      req.params.planId as string,
    );
    res.json({ data: history });
  },
};
