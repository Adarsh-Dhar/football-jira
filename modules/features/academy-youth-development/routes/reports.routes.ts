import { Router } from "express";

import {
  AcademyPermission,
} from "../policies/permissions.ts";

import {
  auditAccess,
  authenticate,
  requireClubContext,
  requirePermission,
  validateQuery,
} from "../middleware/index.ts";

import { reportQuerySchema } from "../schemas/reports.schemas.ts";

import { reportsController } from "../controllers/reports.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

// Reports apply the same club boundary and (once services
// land) the same record-level restrictions as the
// underlying data - see policies/permissions.ts.
router.get(
  "/overview",
  requirePermission(AcademyPermission.ReportsRead),
  validateQuery(reportQuerySchema),
  auditAccess({
    action: "reports.overview.read",
    resourceType: "report",
  }),
  reportsController.getOverview,
);

router.get(
  "/players",
  requirePermission(AcademyPermission.ReportsRead),
  validateQuery(reportQuerySchema),
  auditAccess({
    action: "reports.players.read",
    resourceType: "report",
  }),
  reportsController.getPlayerReport,
);

router.get(
  "/teams",
  requirePermission(AcademyPermission.ReportsRead),
  validateQuery(reportQuerySchema),
  auditAccess({
    action: "reports.teams.read",
    resourceType: "report",
  }),
  reportsController.getTeamReport,
);

router.get(
  "/attendance",
  requirePermission(AcademyPermission.ReportsRead),
  validateQuery(reportQuerySchema),
  auditAccess({
    action: "reports.attendance.read",
    resourceType: "report",
  }),
  reportsController.getAttendanceReport,
);

router.get(
  "/development",
  requirePermission(AcademyPermission.ReportsRead),
  validateQuery(reportQuerySchema),
  auditAccess({
    action: "reports.development.read",
    resourceType: "report",
  }),
  reportsController.getDevelopmentReport,
);

router.get(
  "/assessments",
  requirePermission(AcademyPermission.ReportsRead),
  validateQuery(reportQuerySchema),
  auditAccess({
    action: "reports.assessments.read",
    resourceType: "report",
  }),
  reportsController.getAssessmentReport,
);

router.get(
  "/trials",
  requirePermission(AcademyPermission.ReportsRead),
  validateQuery(reportQuerySchema),
  auditAccess({
    action: "reports.trials.read",
    resourceType: "report",
  }),
  reportsController.getTrialReport,
);

router.get(
  "/registrations",
  requirePermission(AcademyPermission.ReportsRead),
  validateQuery(reportQuerySchema),
  auditAccess({
    action: "reports.registrations.read",
    resourceType: "report",
  }),
  reportsController.getRegistrationReport,
);

router.get(
  "/coaches",
  requirePermission(AcademyPermission.ReportsRead),
  validateQuery(reportQuerySchema),
  auditAccess({
    action: "reports.coaches.read",
    resourceType: "report",
  }),
  reportsController.getCoachReport,
);

router.get(
  "/progression",
  requirePermission(AcademyPermission.ReportsRead),
  validateQuery(reportQuerySchema),
  auditAccess({
    action: "reports.progression.read",
    resourceType: "report",
  }),
  reportsController.getProgressionReport,
);

export default router;
