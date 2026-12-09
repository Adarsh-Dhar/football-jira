import { Router } from "express";

import {
  AcademyPermission,
} from "../policies/permissions.ts";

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
  assignCoachSchema,
  assignPlayerSchema,
  createTeamSchema,
  listTeamsQuerySchema,
  teamCoachParamsSchema,
  teamIdParamsSchema,
  teamMemberParamsSchema,
  updateTeamSchema,
} from "../schemas/teams.schemas.ts";

import { teamsController } from "../controllers/teams.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requirePermission(AcademyPermission.TeamsRead),
  validateQuery(listTeamsQuerySchema),
  auditAccess({
    action: "teams.list",
    resourceType: "team",
  }),
  teamsController.listTeams,
);

router.post(
  "/",
  requirePermission(AcademyPermission.TeamsManage),
  validateBody(createTeamSchema),
  auditMutation({
    action: "teams.create",
    resourceType: "team",
  }),
  teamsController.createTeam,
);

router.get(
  "/:teamId",
  requirePermission(AcademyPermission.TeamsRead),
  validateParams(teamIdParamsSchema),
  auditAccess({
    action: "teams.read",
    resourceType: "team",
    resourceIdParam: "teamId",
  }),
  teamsController.getTeam,
);

router.patch(
  "/:teamId",
  requirePermission(AcademyPermission.TeamsManage),
  validateParams(teamIdParamsSchema),
  validateBody(updateTeamSchema),
  auditMutation({
    action: "teams.update",
    resourceType: "team",
    resourceIdParam: "teamId",
  }),
  teamsController.updateTeam,
);

router.post(
  "/:teamId/players",
  requirePermission(AcademyPermission.TeamsManage),
  validateParams(teamIdParamsSchema),
  validateBody(assignPlayerSchema),
  auditMutation({
    action: "teams.assign_player",
    resourceType: "team",
    resourceIdParam: "teamId",
  }),
  teamsController.assignPlayer,
);

router.delete(
  "/:teamId/players/:playerId",
  requirePermission(AcademyPermission.TeamsManage),
  validateParams(teamMemberParamsSchema),
  auditMutation({
    action: "teams.remove_player",
    resourceType: "team",
    resourceIdParam: "teamId",
  }),
  teamsController.removePlayer,
);

router.post(
  "/:teamId/coaches",
  requirePermission(AcademyPermission.TeamsManage),
  validateParams(teamIdParamsSchema),
  validateBody(assignCoachSchema),
  auditMutation({
    action: "teams.assign_coach",
    resourceType: "team",
    resourceIdParam: "teamId",
  }),
  teamsController.assignCoach,
);

router.delete(
  "/:teamId/coaches/:coachId",
  requirePermission(AcademyPermission.TeamsManage),
  validateParams(teamCoachParamsSchema),
  auditMutation({
    action: "teams.remove_coach",
    resourceType: "team",
    resourceIdParam: "teamId",
  }),
  teamsController.removeCoach,
);

router.get(
  "/:teamId/roster",
  requirePermission(AcademyPermission.TeamsRead),
  validateParams(teamIdParamsSchema),
  auditAccess({
    action: "teams.roster.read",
    resourceType: "team",
    resourceIdParam: "teamId",
  }),
  teamsController.getRoster,
);

router.get(
  "/:teamId/history",
  requirePermission(AcademyPermission.TeamsRead),
  validateParams(teamIdParamsSchema),
  auditAccess({
    action: "teams.history.read",
    resourceType: "team",
    resourceIdParam: "teamId",
  }),
  teamsController.getTeamHistory,
);

export default router;
