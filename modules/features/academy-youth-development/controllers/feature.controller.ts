import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getEducationService,
  getFixtureService,
  getPlacementService,
  getScholarshipService,
  type CommitmentListQuery,
  type CreateCommitmentInput,
  type CreateFixtureInput,
  type CreatePlacementInput,
  type CreateScholarshipInput,
  type FixtureListQuery,
  type PlacementListQuery,
  type ScholarshipListQuery,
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

function param(req: Request, key: string): string {
  return req.params[key] as string;
}

// ---------------------------------------------------------------------------
// Education commitments
// ---------------------------------------------------------------------------

export const educationController = {
  async listCommitments(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getEducationService();
    const result = await service.list(
      clubId,
      req.query as unknown as CommitmentListQuery,
    );
    res.json(result);
  },

  async listPlayerCommitments(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getEducationService();
    const result = await service.list(clubId, {
      playerId: param(req, "playerId"),
      page: 1,
      limit: 100,
    });
    res.json(result);
  },

  async createCommitment(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getEducationService();
    const commitment = await service.create(
      clubId,
      actorId,
      req.body as CreateCommitmentInput,
      correlationId,
    );
    res.status(201).json({ data: commitment });
  },

  async getCommitment(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getEducationService();
    const commitment = await service.get(
      clubId,
      param(req, "commitmentId"),
    );
    res.json({ data: commitment });
  },

  async updateCommitment(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getEducationService();
    const commitment = await service.update(
      clubId,
      actorId,
      param(req, "commitmentId"),
      req.body,
    );
    res.json({ data: commitment });
  },
};

// ---------------------------------------------------------------------------
// Scholarships
// ---------------------------------------------------------------------------

export const scholarshipsController = {
  async listScholarships(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getScholarshipService();
    const result = await service.list(
      clubId,
      req.query as unknown as ScholarshipListQuery,
    );
    res.json(result);
  },

  async listPlayerScholarships(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getScholarshipService();
    const result = await service.list(clubId, {
      playerId: param(req, "playerId"),
      page: 1,
      limit: 100,
    });
    res.json(result);
  },

  async createScholarship(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getScholarshipService();
    const scholarship = await service.create(
      clubId,
      actorId,
      req.body as CreateScholarshipInput,
      correlationId,
    );
    res.status(201).json({ data: scholarship });
  },

  async getScholarship(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getScholarshipService();
    const scholarship = await service.get(
      clubId,
      param(req, "scholarshipId"),
    );
    res.json({ data: scholarship });
  },

  async updateScholarship(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getScholarshipService();
    const scholarship = await service.update(
      clubId,
      actorId,
      param(req, "scholarshipId"),
      req.body,
    );
    res.json({ data: scholarship });
  },

  async decideScholarship(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getScholarshipService();
    const { decision, notes } = req.body as {
      decision: "awarded" | "rejected" | "withdrawn";
      notes?: string;
    };
    const scholarship = await service.decide(
      clubId,
      actorId,
      param(req, "scholarshipId"),
      decision,
      notes,
      correlationId,
    );
    res.json({ data: scholarship });
  },

  async renewScholarship(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getScholarshipService();
    const scholarship = await service.renew(
      clubId,
      actorId,
      param(req, "scholarshipId"),
      correlationId,
    );
    res.json({ data: scholarship });
  },
};

// ---------------------------------------------------------------------------
// Loan / development placements
// ---------------------------------------------------------------------------

export const placementsController = {
  async listPlacements(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getPlacementService();
    const result = await service.list(
      clubId,
      req.query as unknown as PlacementListQuery,
    );
    res.json(result);
  },

  async listPlayerPlacements(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getPlacementService();
    const result = await service.list(clubId, {
      playerId: param(req, "playerId"),
      page: 1,
      limit: 100,
    });
    res.json(result);
  },

  async createPlacement(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getPlacementService();
    const placement = await service.create(
      clubId,
      actorId,
      req.body as CreatePlacementInput,
      correlationId,
    );
    res.status(201).json({ data: placement });
  },

  async getPlacement(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getPlacementService();
    const placement = await service.get(
      clubId,
      param(req, "placementId"),
    );
    res.json({ data: placement });
  },

  async updatePlacement(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getPlacementService();
    const placement = await service.update(
      clubId,
      param(req, "placementId"),
      req.body,
    );
    res.json({ data: placement });
  },

  async approvePlacement(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getPlacementService();
    const placement = await service.approve(
      clubId,
      actorId,
      param(req, "placementId"),
      correlationId,
    );
    res.json({ data: placement });
  },

  async rejectPlacement(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getPlacementService();
    const placement = await service.reject(
      clubId,
      actorId,
      param(req, "placementId"),
      correlationId,
    );
    res.json({ data: placement });
  },

  async activatePlacement(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getPlacementService();
    const placement = await service.activate(
      clubId,
      actorId,
      param(req, "placementId"),
      correlationId,
    );
    res.json({ data: placement });
  },

  async completePlacement(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getPlacementService();
    const placement = await service.complete(
      clubId,
      actorId,
      param(req, "placementId"),
      req.body,
      correlationId,
    );
    res.json({ data: placement });
  },

  async terminatePlacement(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getPlacementService();
    const reason = (req.body as { reason?: string }).reason;
    const placement = await service.terminate(
      clubId,
      actorId,
      param(req, "placementId"),
      reason,
      correlationId,
    );
    res.json({ data: placement });
  },
};

// ---------------------------------------------------------------------------
// Match fixtures
// ---------------------------------------------------------------------------

export const fixturesController = {
  async listFixtures(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getFixtureService();
    const result = await service.list(
      clubId,
      req.query as unknown as FixtureListQuery,
    );
    res.json(result);
  },

  async listTeamFixtures(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getFixtureService();
    const result = await service.list(clubId, {
      teamId: param(req, "teamId"),
      page: 1,
      limit: 100,
    });
    res.json(result);
  },

  async createFixture(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getFixtureService();
    const fixture = await service.create(
      clubId,
      actorId,
      req.body as CreateFixtureInput,
      correlationId,
    );
    res.status(201).json({ data: fixture });
  },

  async getFixture(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getFixtureService();
    const fixture = await service.get(
      clubId,
      param(req, "fixtureId"),
    );
    res.json({ data: fixture });
  },

  async updateFixture(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getFixtureService();
    const fixture = await service.update(
      clubId,
      param(req, "fixtureId"),
      req.body,
    );
    res.json({ data: fixture });
  },

  async postponeFixture(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getFixtureService();
    const fixture = await service.postpone(
      clubId,
      actorId,
      param(req, "fixtureId"),
      req.body,
      correlationId,
    );
    res.json({ data: fixture });
  },

  async rescheduleFixture(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getFixtureService();
    const { scheduledAt } = req.body as { scheduledAt: string };
    const fixture = await service.reschedule(
      clubId,
      actorId,
      param(req, "fixtureId"),
      scheduledAt,
      correlationId,
    );
    res.json({ data: fixture });
  },

  async cancelFixture(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getFixtureService();
    const { reason } = req.body as { reason?: string };
    const fixture = await service.cancel(
      clubId,
      actorId,
      param(req, "fixtureId"),
      reason,
      correlationId,
    );
    res.json({ data: fixture });
  },

  async recordFixtureResult(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getFixtureService();
    const fixture = await service.recordResult(
      clubId,
      actorId,
      param(req, "fixtureId"),
      req.body as {
        homeScore: number;
        awayScore: number;
        notes?: string;
      },
      correlationId,
    );
    res.json({ data: fixture });
  },
};
