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
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/index.ts";

import {
  assignCaseSchema,
  caseActionParamsSchema,
  caseIdParamsSchema,
  createSafeguardingReportSchema,
  listCasesQuerySchema,
  recordCaseActionSchema,
  recordCaseReviewSchema,
  updateCaseSchema,
} from "../schemas/safeguarding.schemas.ts";

import { safeguardingController } from "../controllers/safeguarding.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

// Safeguarding is highly restricted: every route requires
// the dedicated safeguarding permissions - general academy
// staff permissions do not grant access.
router.get(
  "/cases",
  requirePermission(AcademyPermission.SafeguardingRead),
  validateQuery(listCasesQuerySchema),
  auditAccess({
    action: "safeguarding.cases.list",
    resourceType: "safeguarding_case",
  }),
  safeguardingController.listCases,
);

router.post(
  "/reports",
  requireAnyPermission(
    AcademyPermission.SafeguardingManage,
    AcademyPermission.SafeguardingRead,
  ),
  validateBody(createSafeguardingReportSchema),
  auditMutation({
    action: "safeguarding.report.submit",
    resourceType: "safeguarding_case",
  }),
  safeguardingController.createReport,
);

router.get(
  "/cases/:caseId",
  requirePermission(AcademyPermission.SafeguardingRead),
  validateParams(caseIdParamsSchema),
  auditAccess({
    action: "safeguarding.case.read",
    resourceType: "safeguarding_case",
    resourceIdParam: "caseId",
  }),
  safeguardingController.getCase,
);

router.post(
  "/cases/:caseId/assign",
  requirePermission(AcademyPermission.SafeguardingManage),
  validateParams(caseIdParamsSchema),
  validateBody(assignCaseSchema),
  auditMutation({
    action: "safeguarding.case.assign",
    resourceType: "safeguarding_case",
    resourceIdParam: "caseId",
  }),
  safeguardingController.assignCase,
);

router.patch(
  "/cases/:caseId",
  requirePermission(AcademyPermission.SafeguardingManage),
  validateParams(caseIdParamsSchema),
  validateBody(updateCaseSchema),
  auditMutation({
    action: "safeguarding.case.update",
    resourceType: "safeguarding_case",
    resourceIdParam: "caseId",
  }),
  safeguardingController.updateCase,
);

router.post(
  "/cases/:caseId/actions",
  requirePermission(AcademyPermission.SafeguardingManage),
  validateParams(caseIdParamsSchema),
  validateBody(recordCaseActionSchema),
  auditMutation({
    action: "safeguarding.case.action",
    resourceType: "safeguarding_case",
    resourceIdParam: "caseId",
  }),
  safeguardingController.recordAction,
);

router.post(
  "/cases/:caseId/reviews",
  requirePermission(AcademyPermission.SafeguardingManage),
  validateParams(caseIdParamsSchema),
  validateBody(recordCaseReviewSchema),
  auditMutation({
    action: "safeguarding.case.review",
    resourceType: "safeguarding_case",
    resourceIdParam: "caseId",
  }),
  safeguardingController.recordReview,
);

router.get(
  "/cases/:caseId/audit",
  requirePermission(AcademyPermission.SafeguardingRead),
  validateParams(caseIdParamsSchema),
  auditAccess({
    action: "safeguarding.case.audit.read",
    resourceType: "safeguarding_case",
    resourceIdParam: "caseId",
  }),
  safeguardingController.getAuditHistory,
);

export default router;
