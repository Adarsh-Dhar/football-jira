import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getTrialService,
} from "../services/index.ts";
import type { TrialListQuery } from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
} {
  // Trial applications are public: the club is resolved from
  // the x-club-id header when no authenticated context exists.
  const clubId =
    req.clubId ??
    (typeof req.headers["x-club-id"] === "string"
      ? req.headers["x-club-id"]
      : undefined);

  if (!clubId) {
    throw new HttpError(400, "Club context could not be determined");
  }
  return { clubId, actorId: req.auth?.userId };
}

export const trialsController = {
  async createApplication(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTrialService();
    const trial = await service.createApplication(
      clubId,
      req.body,
      req.requestId,
    );
    res.status(201).json({ data: trial });
  },

  async listTrials(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTrialService();
    const result = await service.list(
      clubId,
      req.query as unknown as TrialListQuery,
    );
    res.json(result);
  },

  async getTrial(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTrialService();
    const trial = await service.get(
      clubId,
      req.params.trialId as string,
    );
    res.json({ data: trial });
  },

  async scheduleTrial(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrialService();
    const trial = await service.schedule(
      clubId,
      actorId,
      req.params.trialId as string,
      req.body,
      req.requestId,
    );
    res.json({ data: trial });
  },

  async recordScoutFeedback(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrialService();
    const feedback = await service.recordFeedback(
      clubId,
      actorId,
      req.params.trialId as string,
      "scout",
      req.body,
      req.requestId,
    );
    res.status(201).json({ data: feedback });
  },

  async recordCoachFeedback(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrialService();
    const feedback = await service.recordFeedback(
      clubId,
      actorId,
      req.params.trialId as string,
      "coach",
      req.body,
      req.requestId,
    );
    res.status(201).json({ data: feedback });
  },

  async recordDecision(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const body = req.body as {
      decision: string;
      notes?: string;
    };
    const service = await getTrialService();
    const trial = await service.recordDecision(
      clubId,
      actorId,
      req.params.trialId as string,
      body.decision,
      body.notes,
      req.requestId,
    );
    res.json({ data: trial });
  },

  async approveCandidate(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrialService();
    const trial = await service.approve(
      clubId,
      actorId,
      req.params.trialId as string,
      req.requestId,
    );
    res.json({ data: trial });
  },

  async rejectCandidate(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const body = req.body as { notes?: string };
    const service = await getTrialService();
    const trial = await service.reject(
      clubId,
      actorId,
      req.params.trialId as string,
      body.notes,
      req.requestId,
    );
    res.json({ data: trial });
  },

  async convertToPlayer(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrialService();
    const result = await service.convertToPlayer(
      clubId,
      actorId,
      req.params.trialId as string,
      req.requestId,
    );
    res.status(201).json({ data: result });
  },
};
