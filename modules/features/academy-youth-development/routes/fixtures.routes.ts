import { Router } from "express";

import { AcademyPermission } from "../policies/permissions.ts";

import {
  auditAccess,
  auditMutation,
  authenticate,
  requireClubContext,
  requirePermission,
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/index.ts";

import {
  createFixtureSchema,
  fixtureCancelSchema,
  fixtureParamsSchema,
  fixturePostponeSchema,
  fixtureResultSchema,
  listFixturesQuerySchema,
  teamFixturesParamsSchema,
  updateFixtureSchema,
} from "../schemas/feature.schemas.ts";

import { fixturesController } from "../controllers/feature.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requirePermission(AcademyPermission.FixturesRead),
  validateQuery(listFixturesQuerySchema),
  auditAccess({
    action: "fixtures.list",
    resourceType: "fixture",
  }),
  fixturesController.listFixtures,
);

router.post(
  "/",
  requirePermission(AcademyPermission.FixturesManage),
  validateBody(createFixtureSchema),
  auditMutation({
    action: "fixtures.create",
    resourceType: "fixture",
  }),
  fixturesController.createFixture,
);

router.get(
  "/teams/:teamId",
  requirePermission(AcademyPermission.FixturesRead),
  validateParams(teamFixturesParamsSchema),
  auditAccess({
    action: "fixtures.team_list.read",
    resourceType: "team",
    resourceIdParam: "teamId",
  }),
  fixturesController.listTeamFixtures,
);

router.get(
  "/:fixtureId",
  requirePermission(AcademyPermission.FixturesRead),
  validateParams(fixtureParamsSchema),
  auditAccess({
    action: "fixtures.read",
    resourceType: "fixture",
    resourceIdParam: "fixtureId",
  }),
  fixturesController.getFixture,
);

router.patch(
  "/:fixtureId",
  requirePermission(AcademyPermission.FixturesManage),
  validateParams(fixtureParamsSchema),
  validateBody(updateFixtureSchema),
  auditMutation({
    action: "fixtures.update",
    resourceType: "fixture",
    resourceIdParam: "fixtureId",
  }),
  fixturesController.updateFixture,
);

router.post(
  "/:fixtureId/postpone",
  requirePermission(AcademyPermission.FixturesManage),
  validateParams(fixtureParamsSchema),
  validateBody(fixturePostponeSchema),
  auditMutation({
    action: "fixtures.postpone",
    resourceType: "fixture",
    resourceIdParam: "fixtureId",
  }),
  fixturesController.postponeFixture,
);

router.post(
  "/:fixtureId/reschedule",
  requirePermission(AcademyPermission.FixturesManage),
  validateParams(fixtureParamsSchema),
  validateBody(fixturePostponeSchema),
  auditMutation({
    action: "fixtures.reschedule",
    resourceType: "fixture",
    resourceIdParam: "fixtureId",
  }),
  fixturesController.rescheduleFixture,
);

router.post(
  "/:fixtureId/cancel",
  requirePermission(AcademyPermission.FixturesManage),
  validateParams(fixtureParamsSchema),
  validateBody(fixtureCancelSchema),
  auditMutation({
    action: "fixtures.cancel",
    resourceType: "fixture",
    resourceIdParam: "fixtureId",
  }),
  fixturesController.cancelFixture,
);

router.post(
  "/:fixtureId/result",
  requirePermission(AcademyPermission.FixturesManage),
  validateParams(fixtureParamsSchema),
  validateBody(fixtureResultSchema),
  auditMutation({
    action: "fixtures.result",
    resourceType: "fixture",
    resourceIdParam: "fixtureId",
  }),
  fixturesController.recordFixtureResult,
);

export default router;
