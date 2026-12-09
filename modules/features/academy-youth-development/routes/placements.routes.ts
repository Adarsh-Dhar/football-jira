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
  createPlacementSchema,
  listPlacementsQuerySchema,
  placementOutcomeSchema,
  placementParamsSchema,
  playerPlacementsParamsSchema,
  updatePlacementSchema,
} from "../schemas/feature.schemas.ts";

import { placementsController } from "../controllers/feature.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requirePermission(AcademyPermission.PlacementsRead),
  validateQuery(listPlacementsQuerySchema),
  auditAccess({
    action: "placements.list",
    resourceType: "player_placement",
  }),
  placementsController.listPlacements,
);

router.post(
  "/",
  requirePermission(AcademyPermission.PlacementsManage),
  validateBody(createPlacementSchema),
  auditMutation({
    action: "placements.create",
    resourceType: "player_placement",
  }),
  placementsController.createPlacement,
);

router.get(
  "/players/:playerId",
  requirePermission(AcademyPermission.PlacementsRead),
  validateParams(playerPlacementsParamsSchema),
  requirePlayerAccess(),
  auditAccess({
    action: "placements.player_list.read",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  placementsController.listPlayerPlacements,
);

router.get(
  "/:placementId",
  requirePermission(AcademyPermission.PlacementsRead),
  validateParams(placementParamsSchema),
  auditAccess({
    action: "placements.read",
    resourceType: "player_placement",
    resourceIdParam: "placementId",
  }),
  placementsController.getPlacement,
);

router.patch(
  "/:placementId",
  requirePermission(AcademyPermission.PlacementsManage),
  validateParams(placementParamsSchema),
  validateBody(updatePlacementSchema),
  auditMutation({
    action: "placements.update",
    resourceType: "player_placement",
    resourceIdParam: "placementId",
  }),
  placementsController.updatePlacement,
);

router.post(
  "/:placementId/approve",
  requirePermission(AcademyPermission.PlacementsManage),
  validateParams(placementParamsSchema),
  auditMutation({
    action: "placements.approve",
    resourceType: "player_placement",
    resourceIdParam: "placementId",
  }),
  placementsController.approvePlacement,
);

router.post(
  "/:placementId/reject",
  requirePermission(AcademyPermission.PlacementsManage),
  validateParams(placementParamsSchema),
  auditMutation({
    action: "placements.reject",
    resourceType: "player_placement",
    resourceIdParam: "placementId",
  }),
  placementsController.rejectPlacement,
);

router.post(
  "/:placementId/activate",
  requirePermission(AcademyPermission.PlacementsManage),
  validateParams(placementParamsSchema),
  auditMutation({
    action: "placements.activate",
    resourceType: "player_placement",
    resourceIdParam: "placementId",
  }),
  placementsController.activatePlacement,
);

router.post(
  "/:placementId/complete",
  requirePermission(AcademyPermission.PlacementsManage),
  validateParams(placementParamsSchema),
  validateBody(placementOutcomeSchema),
  auditMutation({
    action: "placements.complete",
    resourceType: "player_placement",
    resourceIdParam: "placementId",
  }),
  placementsController.completePlacement,
);

router.post(
  "/:placementId/terminate",
  requirePermission(AcademyPermission.PlacementsManage),
  validateParams(placementParamsSchema),
  validateBody(placementOutcomeSchema),
  auditMutation({
    action: "placements.terminate",
    resourceType: "player_placement",
    resourceIdParam: "placementId",
  }),
  placementsController.terminatePlacement,
);

export default router;
