import { Router } from "express";

import {
  AcademyPermission,
} from "../policies/permissions.ts";

import {
  auditAccess,
  auditMutation,
  authenticate,
  requireAnyPermission,
  requireClubContext,
  requirePermission,
  requirePlayerAccess,
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/index.ts";

import {
  createPathwaySchema,
  createStageSchema,
  listPathwaysQuerySchema,
  pathwayIdParamsSchema,
  playerProgressionParamsSchema,
  requestTransitionSchema,
  stageParamsSchema,
  transitionDecisionSchema,
  transitionParamsSchema,
  updatePathwaySchema,
  updateStageSchema,
} from "../schemas/pathways.schemas.ts";

import { pathwaysController } from "../controllers/pathways.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/players/:playerId/progression",
  requireAnyPermission(
    AcademyPermission.PathwaysRead,
    AcademyPermission.PlayersRead,
  ),
  validateParams(playerProgressionParamsSchema),
  requirePlayerAccess(),
  auditAccess({
    action: "pathways.progression.read",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  pathwaysController.getPlayerProgression,
);

router.get(
  "/players/:playerId/transitions",
  requireAnyPermission(
    AcademyPermission.PathwaysRead,
    AcademyPermission.PlayersRead,
  ),
  validateParams(playerProgressionParamsSchema),
  requirePlayerAccess(),
  auditAccess({
    action: "pathways.transitions.read",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  pathwaysController.getTransitionHistory,
);

router.post(
  "/transitions",
  requirePermission(AcademyPermission.PathwaysManage),
  validateBody(requestTransitionSchema),
  auditMutation({
    action: "pathways.transition.request",
    resourceType: "pathway_transition",
  }),
  pathwaysController.requestTransition,
);

router.post(
  "/transitions/:transitionId/approve",
  requirePermission(AcademyPermission.PathwaysManage),
  validateParams(transitionParamsSchema),
  validateBody(transitionDecisionSchema),
  auditMutation({
    action: "pathways.transition.approve",
    resourceType: "pathway_transition",
    resourceIdParam: "transitionId",
  }),
  pathwaysController.approveTransition,
);

router.post(
  "/transitions/:transitionId/reject",
  requirePermission(AcademyPermission.PathwaysManage),
  validateParams(transitionParamsSchema),
  validateBody(transitionDecisionSchema),
  auditMutation({
    action: "pathways.transition.reject",
    resourceType: "pathway_transition",
    resourceIdParam: "transitionId",
  }),
  pathwaysController.rejectTransition,
);

router.get(
  "/",
  requirePermission(AcademyPermission.PathwaysRead),
  validateQuery(listPathwaysQuerySchema),
  auditAccess({
    action: "pathways.list",
    resourceType: "pathway",
  }),
  pathwaysController.listPathways,
);

router.post(
  "/",
  requirePermission(AcademyPermission.PathwaysManage),
  validateBody(createPathwaySchema),
  auditMutation({
    action: "pathways.create",
    resourceType: "pathway",
  }),
  pathwaysController.createPathway,
);

router.get(
  "/:pathwayId",
  requirePermission(AcademyPermission.PathwaysRead),
  validateParams(pathwayIdParamsSchema),
  auditAccess({
    action: "pathways.read",
    resourceType: "pathway",
    resourceIdParam: "pathwayId",
  }),
  pathwaysController.getPathway,
);

router.patch(
  "/:pathwayId",
  requirePermission(AcademyPermission.PathwaysManage),
  validateParams(pathwayIdParamsSchema),
  validateBody(updatePathwaySchema),
  auditMutation({
    action: "pathways.update",
    resourceType: "pathway",
    resourceIdParam: "pathwayId",
  }),
  pathwaysController.updatePathway,
);

router.post(
  "/:pathwayId/stages",
  requirePermission(AcademyPermission.PathwaysManage),
  validateParams(pathwayIdParamsSchema),
  validateBody(createStageSchema),
  auditMutation({
    action: "pathways.stage.create",
    resourceType: "pathway",
    resourceIdParam: "pathwayId",
  }),
  pathwaysController.createStage,
);

router.patch(
  "/:pathwayId/stages/:stageId",
  requirePermission(AcademyPermission.PathwaysManage),
  validateParams(stageParamsSchema),
  validateBody(updateStageSchema),
  auditMutation({
    action: "pathways.stage.update",
    resourceType: "pathway",
    resourceIdParam: "pathwayId",
  }),
  pathwaysController.updateStage,
);

export default router;
