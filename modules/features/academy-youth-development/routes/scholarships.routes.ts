import { Router } from "express";

import { AcademyPermission } from "../policies/permissions.ts";

import {
  auditAccess,
  auditMutation,
  authenticate,
  requireClubContext,
  requirePermission,
  requirePlayerAccess,
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/index.ts";

import {
  createScholarshipSchema,
  listScholarshipsQuerySchema,
  playerScholarshipsParamsSchema,
  scholarshipDecisionSchema,
  scholarshipParamsSchema,
  updateScholarshipSchema,
} from "../schemas/feature.schemas.ts";

import { scholarshipsController } from "../controllers/feature.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requirePermission(AcademyPermission.ScholarshipsRead),
  validateQuery(listScholarshipsQuerySchema),
  auditAccess({
    action: "scholarships.list",
    resourceType: "scholarship",
  }),
  scholarshipsController.listScholarships,
);

router.post(
  "/",
  requirePermission(AcademyPermission.ScholarshipsManage),
  validateBody(createScholarshipSchema),
  auditMutation({
    action: "scholarships.create",
    resourceType: "scholarship",
  }),
  scholarshipsController.createScholarship,
);

router.get(
  "/players/:playerId",
  requirePermission(AcademyPermission.ScholarshipsRead),
  validateParams(playerScholarshipsParamsSchema),
  requirePlayerAccess(),
  auditAccess({
    action: "scholarships.player_list.read",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  scholarshipsController.listPlayerScholarships,
);

router.get(
  "/:scholarshipId",
  requirePermission(AcademyPermission.ScholarshipsRead),
  validateParams(scholarshipParamsSchema),
  auditAccess({
    action: "scholarships.read",
    resourceType: "scholarship",
    resourceIdParam: "scholarshipId",
  }),
  scholarshipsController.getScholarship,
);

router.patch(
  "/:scholarshipId",
  requirePermission(AcademyPermission.ScholarshipsManage),
  validateParams(scholarshipParamsSchema),
  validateBody(updateScholarshipSchema),
  auditMutation({
    action: "scholarships.update",
    resourceType: "scholarship",
    resourceIdParam: "scholarshipId",
  }),
  scholarshipsController.updateScholarship,
);

router.post(
  "/:scholarshipId/decision",
  requirePermission(AcademyPermission.ScholarshipsManage),
  validateParams(scholarshipParamsSchema),
  validateBody(scholarshipDecisionSchema),
  auditMutation({
    action: "scholarships.decision",
    resourceType: "scholarship",
    resourceIdParam: "scholarshipId",
  }),
  scholarshipsController.decideScholarship,
);

router.post(
  "/:scholarshipId/renew",
  requirePermission(AcademyPermission.ScholarshipsManage),
  validateParams(scholarshipParamsSchema),
  auditMutation({
    action: "scholarships.renew",
    resourceType: "scholarship",
    resourceIdParam: "scholarshipId",
  }),
  scholarshipsController.renewScholarship,
);

export default router;
