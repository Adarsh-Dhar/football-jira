import { Router } from "express";

import {
  AcademyPermission,
} from "../policies/permissions.ts";

import {
  auditAccess,
  auditMutation,
  authenticate,
  idempotency,
  requireClubContext,
  requirePermission,
  strictRateLimit,
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/index.ts";

import {
  agreementIdParamsSchema,
  approvalDecisionSchema,
  createAgreementSchema,
  sendForSignatureSchema,
  terminateAgreementSchema,
  updateAgreementSchema,
} from "../schemas/contracts.schemas.ts";
import { paginationQuerySchema } from "../schemas/common.schemas.ts";

import { contractsController } from "../controllers/contracts.controller.ts";

const router = Router();

// DocuSign Connect webhook - public endpoint authenticated by
// the payload's custom fields carrying club/agreement ids.
// Registered before the auth middleware.
router.post(
  "/webhooks/docusign",
  contractsController.docusignWebhook,
);

router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requirePermission(AcademyPermission.ContractsRead),
  validateQuery(paginationQuerySchema),
  auditAccess({
    action: "contracts.list",
    resourceType: "agreement",
  }),
  contractsController.listAgreements,
);

router.post(
  "/",
  requirePermission(AcademyPermission.ContractsManage),
  validateBody(createAgreementSchema),
  auditMutation({
    action: "contracts.create",
    resourceType: "agreement",
  }),
  contractsController.createAgreement,
);

router.get(
  "/:agreementId",
  requirePermission(AcademyPermission.ContractsRead),
  validateParams(agreementIdParamsSchema),
  auditAccess({
    action: "contracts.read",
    resourceType: "agreement",
    resourceIdParam: "agreementId",
  }),
  contractsController.getAgreement,
);

router.patch(
  "/:agreementId",
  requirePermission(AcademyPermission.ContractsManage),
  validateParams(agreementIdParamsSchema),
  validateBody(updateAgreementSchema),
  auditMutation({
    action: "contracts.update",
    resourceType: "agreement",
    resourceIdParam: "agreementId",
  }),
  contractsController.updateAgreement,
);

router.post(
  "/:agreementId/submit",
  requirePermission(AcademyPermission.ContractsManage),
  validateParams(agreementIdParamsSchema),
  auditMutation({
    action: "contracts.submit",
    resourceType: "agreement",
    resourceIdParam: "agreementId",
  }),
  contractsController.submitForApproval,
);

router.post(
  "/:agreementId/approve",
  requirePermission(AcademyPermission.ContractsManage),
  strictRateLimit,
  validateParams(agreementIdParamsSchema),
  validateBody(approvalDecisionSchema),
  auditMutation({
    action: "contracts.approve",
    resourceType: "agreement",
    resourceIdParam: "agreementId",
  }),
  contractsController.approveAgreement,
);

router.post(
  "/:agreementId/reject",
  requirePermission(AcademyPermission.ContractsManage),
  validateParams(agreementIdParamsSchema),
  validateBody(approvalDecisionSchema),
  auditMutation({
    action: "contracts.reject",
    resourceType: "agreement",
    resourceIdParam: "agreementId",
  }),
  contractsController.rejectAgreement,
);

router.post(
  "/:agreementId/send-for-signature",
  requirePermission(AcademyPermission.ContractsManage),
  idempotency(),
  validateParams(agreementIdParamsSchema),
  validateBody(sendForSignatureSchema),
  auditMutation({
    action: "contracts.send_for_signature",
    resourceType: "agreement",
    resourceIdParam: "agreementId",
  }),
  contractsController.sendForSignature,
);

router.get(
  "/:agreementId/signature-status",
  requirePermission(AcademyPermission.ContractsRead),
  validateParams(agreementIdParamsSchema),
  auditAccess({
    action: "contracts.signature_status.read",
    resourceType: "agreement",
    resourceIdParam: "agreementId",
  }),
  contractsController.getSignatureStatus,
);

router.post(
  "/:agreementId/renewals",
  requirePermission(AcademyPermission.ContractsManage),
  validateParams(agreementIdParamsSchema),
  auditMutation({
    action: "contracts.renewal.record",
    resourceType: "agreement",
    resourceIdParam: "agreementId",
  }),
  contractsController.recordRenewal,
);

router.post(
  "/:agreementId/terminate",
  requirePermission(AcademyPermission.ContractsManage),
  validateParams(agreementIdParamsSchema),
  validateBody(terminateAgreementSchema),
  auditMutation({
    action: "contracts.terminate",
    resourceType: "agreement",
    resourceIdParam: "agreementId",
  }),
  contractsController.terminateAgreement,
);

export default router;
