import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getPathwayService,
  type CreatePathwayInput,
  type CreateStageInput,
  type PathwayListQuery,
  type RequestTransitionInput,
  type TransitionDecisionInput,
} from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
  correlationId?: string;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return {
    clubId: req.clubId,
    actorId: req.auth?.userId,
    correlationId: req.requestId,
  };
}

const pathwaysController = {
  async listPathways(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getPathwayService();
    const result = await service.list(
      clubId,
      req.query as unknown as PathwayListQuery,
    );
    res.json(result);
  },

  async createPathway(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getPathwayService();
    const pathway = await service.create(
      clubId,
      actorId,
      req.body as CreatePathwayInput,
      correlationId,
    );
    res.status(201).json({ data: pathway });
  },

  async getPathway(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getPathwayService();
    const pathway = await service.get(
      clubId,
      req.params.pathwayId as string,
    );
    res.json({ data: pathway });
  },

  async updatePathway(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getPathwayService();
    const pathway = await service.update(
      clubId,
      actorId,
      req.params.pathwayId as string,
      req.body,
    );
    res.json({ data: pathway });
  },

  async createStage(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getPathwayService();
    const pathway = await service.createStage(
      clubId,
      actorId,
      req.params.pathwayId as string,
      req.body as CreateStageInput,
    );
    res.status(201).json({ data: pathway });
  },

  async updateStage(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getPathwayService();
    const pathway = await service.updateStage(
      clubId,
      actorId,
      req.params.pathwayId as string,
      req.params.stageId as string,
      req.body as Partial<CreateStageInput>,
    );
    res.json({ data: pathway });
  },

  async getPlayerProgression(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getPathwayService();
    const progression = await service.getPlayerProgression(
      clubId,
      req.params.playerId as string,
    );
    res.json({ data: progression });
  },

  async getTransitionHistory(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getPathwayService();
    const transitions = await service.getTransitionHistory(
      clubId,
      req.params.playerId as string,
    );
    res.json({ data: transitions });
  },

  async requestTransition(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getPathwayService();
    const transition = await service.requestTransition(
      clubId,
      actorId,
      req.body as RequestTransitionInput,
      correlationId,
    );
    res.status(201).json({ data: transition });
  },

  async approveTransition(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getPathwayService();
    const transition = await service.approveTransition(
      clubId,
      actorId,
      req.params.transitionId as string,
      req.body as TransitionDecisionInput,
      correlationId,
    );
    res.json({ data: transition });
  },

  async rejectTransition(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getPathwayService();
    const transition = await service.rejectTransition(
      clubId,
      actorId,
      req.params.transitionId as string,
      req.body as TransitionDecisionInput,
      correlationId,
    );
    res.json({ data: transition });
  },
};

export { pathwaysController };
export default pathwaysController;
