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
  createPlayerSchema,
  listPlayersQuerySchema,
  playerIdParamsSchema,
  updatePlayerSchema,
  updatePlayerStatusSchema,
} from "../schemas/players.schemas.ts";

import { playersController } from "../controllers/players.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requirePermission(AcademyPermission.PlayersRead),
  validateQuery(listPlayersQuerySchema),
  auditAccess({
    action: "players.list",
    resourceType: "player",
  }),
  playersController.listPlayers,
);

router.post(
  "/",
  requirePermission(AcademyPermission.PlayersCreate),
  validateBody(createPlayerSchema),
  auditMutation({
    action: "players.create",
    resourceType: "player",
  }),
  playersController.createPlayer,
);

router.get(
  "/:playerId",
  requirePermission(AcademyPermission.PlayersRead),
  validateParams(playerIdParamsSchema),
  requirePlayerAccess(),
  auditAccess({
    action: "players.read",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  playersController.getPlayer,
);

router.patch(
  "/:playerId",
  requirePermission(AcademyPermission.PlayersUpdate),
  validateParams(playerIdParamsSchema),
  requirePlayerAccess(),
  validateBody(updatePlayerSchema),
  auditMutation({
    action: "players.update",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  playersController.updatePlayer,
);

router.patch(
  "/:playerId/status",
  requireAnyPermission(
    AcademyPermission.PlayersUpdate,
    AcademyPermission.PlayersCreate,
  ),
  validateParams(playerIdParamsSchema),
  requirePlayerAccess(),
  validateBody(updatePlayerStatusSchema),
  auditMutation({
    action: "players.status_change",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  playersController.updatePlayerStatus,
);

router.get(
  "/:playerId/teams",
  requirePermission(AcademyPermission.PlayersRead),
  validateParams(playerIdParamsSchema),
  requirePlayerAccess(),
  auditAccess({
    action: "players.teams.read",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  playersController.getPlayerTeams,
);

router.get(
  "/:playerId/history",
  requirePermission(AcademyPermission.PlayersRead),
  validateParams(playerIdParamsSchema),
  requirePlayerAccess(),
  auditAccess({
    action: "players.history.read",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  playersController.getPlayerHistory,
);

router.get(
  "/:playerId/development",
  requireAnyPermission(
    AcademyPermission.PlayersRead,
    AcademyPermission.DevelopmentRead,
  ),
  validateParams(playerIdParamsSchema),
  requirePlayerAccess(),
  auditAccess({
    action: "players.development.read",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  playersController.getPlayerDevelopment,
);

export default router;
