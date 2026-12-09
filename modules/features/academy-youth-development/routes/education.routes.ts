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
  commitmentParamsSchema,
  commitmentStatusUpdateSchema,
  createCommitmentSchema,
  listCommitmentsQuerySchema,
  playerCommitmentsParamsSchema,
  updateCommitmentSchema,
} from "../schemas/feature.schemas.ts";

import { educationController } from "../controllers/feature.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requirePermission(AcademyPermission.EducationRead),
  validateQuery(listCommitmentsQuerySchema),
  auditAccess({
    action: "education.commitments.list",
    resourceType: "education_commitment",
  }),
  educationController.listCommitments,
);

router.post(
  "/",
  requirePermission(AcademyPermission.EducationManage),
  validateBody(createCommitmentSchema),
  auditMutation({
    action: "education.commitment.create",
    resourceType: "education_commitment",
  }),
  educationController.createCommitment,
);

router.get(
  "/players/:playerId",
  requirePermission(AcademyPermission.EducationRead),
  validateParams(playerCommitmentsParamsSchema),
  requirePlayerAccess(),
  auditAccess({
    action: "education.player_commitments.read",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  educationController.listPlayerCommitments,
);

router.get(
  "/:commitmentId",
  requirePermission(AcademyPermission.EducationRead),
  validateParams(commitmentParamsSchema),
  auditAccess({
    action: "education.commitment.read",
    resourceType: "education_commitment",
    resourceIdParam: "commitmentId",
  }),
  educationController.getCommitment,
);

router.patch(
  "/:commitmentId",
  requirePermission(AcademyPermission.EducationManage),
  validateParams(commitmentParamsSchema),
  validateBody(updateCommitmentSchema),
  auditMutation({
    action: "education.commitment.update",
    resourceType: "education_commitment",
    resourceIdParam: "commitmentId",
  }),
  educationController.updateCommitment,
);

router.post(
  "/:commitmentId/status",
  requirePermission(AcademyPermission.EducationManage),
  validateParams(commitmentParamsSchema),
  validateBody(commitmentStatusUpdateSchema),
  auditMutation({
    action: "education.commitment.status",
    resourceType: "education_commitment",
    resourceIdParam: "commitmentId",
  }),
  educationController.updateCommitment,
);

export default router;
