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
  checkConsentQuerySchema,
  consentIdParamsSchema,
  createConsentRequestSchema,
  listConsentsQuerySchema,
  playerConsentParamsSchema,
  recordConsentDecisionSchema,
  updateConsentSchema,
} from "../schemas/guardian-consents.schemas.ts";

import { guardianConsentsController } from "../controllers/guardian-consents.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.post(
  "/",
  requirePermission(AcademyPermission.ConsentsManage),
  validateBody(createConsentRequestSchema),
  auditMutation({
    action: "consents.create",
    resourceType: "consent",
  }),
  guardianConsentsController.createConsentRequest,
);

router.get(
  "/",
  requireAnyPermission(
    AcademyPermission.ConsentsRead,
    AcademyPermission.ConsentsManage,
  ),
  validateQuery(listConsentsQuerySchema),
  auditAccess({
    action: "consents.list",
    resourceType: "consent",
  }),
  guardianConsentsController.listConsents,
);

router.get(
  "/players/:playerId",
  requirePermission(AcademyPermission.ConsentsRead),
  validateParams(
    playerConsentParamsSchema.pick({ playerId: true }),
  ),
  auditAccess({
    action: "consents.list",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  guardianConsentsController.listPlayerConsents,
);

router.get(
  "/check",
  requireAnyPermission(
    AcademyPermission.ConsentsRead,
    AcademyPermission.ConsentsManage,
  ),
  validateQuery(checkConsentQuerySchema),
  auditAccess({
    action: "consents.check",
    resourceType: "consent",
  }),
  guardianConsentsController.checkConsentValidity,
);

router.get(
  "/:consentId",
  requirePermission(AcademyPermission.ConsentsRead),
  validateParams(consentIdParamsSchema),
  auditAccess({
    action: "consents.read",
    resourceType: "consent",
    resourceIdParam: "consentId",
  }),
  guardianConsentsController.getConsent,
);

router.patch(
  "/:consentId",
  requirePermission(AcademyPermission.ConsentsManage),
  validateParams(consentIdParamsSchema),
  validateBody(updateConsentSchema),
  auditMutation({
    action: "consents.update",
    resourceType: "consent",
    resourceIdParam: "consentId",
  }),
  guardianConsentsController.updateConsent,
);

router.post(
  "/:consentId/approve",
  requirePermission(AcademyPermission.ConsentsManage),
  validateParams(consentIdParamsSchema),
  validateBody(recordConsentDecisionSchema),
  auditMutation({
    action: "consents.approve",
    resourceType: "consent",
    resourceIdParam: "consentId",
  }),
  guardianConsentsController.recordConsentApproval,
);

router.post(
  "/:consentId/withdraw",
  requirePermission(AcademyPermission.ConsentsManage),
  validateParams(consentIdParamsSchema),
  validateBody(recordConsentDecisionSchema),
  auditMutation({
    action: "consents.withdraw",
    resourceType: "consent",
    resourceIdParam: "consentId",
  }),
  guardianConsentsController.recordConsentWithdrawal,
);

router.get(
  "/:consentId/history",
  requirePermission(AcademyPermission.ConsentsRead),
  validateParams(consentIdParamsSchema),
  auditAccess({
    action: "consents.history.read",
    resourceType: "consent",
    resourceIdParam: "consentId",
  }),
  guardianConsentsController.getConsentHistory,
);

export default router;
