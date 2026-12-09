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
  attendanceIdParamsSchema,
  listAttendanceQuerySchema,
  playerAttendanceParamsSchema,
  recordAttendanceSchema,
  teamSummaryParamsSchema,
  updateAttendanceSchema,
} from "../schemas/attendance.schemas.ts";

import { attendanceController } from "../controllers/attendance.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/report",
  requirePermission(AcademyPermission.AttendanceRead),
  validateQuery(listAttendanceQuerySchema),
  auditAccess({
    action: "attendance.report.read",
    resourceType: "attendance",
  }),
  attendanceController.getReport,
);

router.get(
  "/players/:playerId/history",
  requireAnyPermission(
    AcademyPermission.AttendanceRead,
    AcademyPermission.PlayersRead,
  ),
  validateParams(
    playerAttendanceParamsSchema.pick({
      playerId: true,
    }),
  ),
  requirePlayerAccess(),
  auditAccess({
    action: "attendance.player_history.read",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  attendanceController.getPlayerHistory,
);

router.get(
  "/teams/:teamId/summary",
  requirePermission(AcademyPermission.AttendanceRead),
  validateParams(teamSummaryParamsSchema),
  auditAccess({
    action: "attendance.team_summary.read",
    resourceType: "team",
    resourceIdParam: "teamId",
  }),
  attendanceController.getTeamSummary,
);

router.get(
  "/",
  requirePermission(AcademyPermission.AttendanceRead),
  validateQuery(listAttendanceQuerySchema),
  auditAccess({
    action: "attendance.list",
    resourceType: "attendance",
  }),
  attendanceController.listAttendance,
);

router.post(
  "/",
  requirePermission(AcademyPermission.AttendanceManage),
  validateBody(recordAttendanceSchema),
  auditMutation({
    action: "attendance.record",
    resourceType: "attendance",
  }),
  attendanceController.recordAttendance,
);

router.patch(
  "/:attendanceId",
  requirePermission(AcademyPermission.AttendanceManage),
  validateParams(attendanceIdParamsSchema),
  validateBody(updateAttendanceSchema),
  auditMutation({
    action: "attendance.update",
    resourceType: "attendance",
    resourceIdParam: "attendanceId",
  }),
  attendanceController.updateAttendance,
);

export default router;
