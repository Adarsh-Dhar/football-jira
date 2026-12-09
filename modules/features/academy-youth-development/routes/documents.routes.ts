import { Router } from "express";

import {
  AcademyPermission,
} from "../policies/permissions.ts";

import {
  academyDocumentUpload,
  auditAccess,
  auditMutation,
  authenticate,
  requireAnyPermission,
  requireClubContext,
  requirePermission,
  requirePlayerAccess,
  uploadRateLimit,
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/index.ts";

import {
  documentIdParamsSchema,
  listDocumentsQuerySchema,
  playerDocumentsParamsSchema,
  recordExpirySchema,
  registerDocumentSchema,
  verifyDocumentSchema,
} from "../schemas/documents.schemas.ts";

import { documentsController } from "../controllers/documents.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.post(
  "/upload",
  requirePermission(AcademyPermission.DocumentsManage),
  uploadRateLimit,
  academyDocumentUpload,
  auditMutation({
    action: "documents.upload",
    resourceType: "document",
  }),
  documentsController.uploadDocument,
);

router.get(
  "/players/:playerId",
  requireAnyPermission(
    AcademyPermission.DocumentsRead,
    AcademyPermission.PlayersRead,
  ),
  validateParams(playerDocumentsParamsSchema),
  requirePlayerAccess(),
  auditAccess({
    action: "documents.player_list.read",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  documentsController.getPlayerDocuments,
);

router.get(
  "/",
  requirePermission(AcademyPermission.DocumentsRead),
  validateQuery(listDocumentsQuerySchema),
  auditAccess({
    action: "documents.list",
    resourceType: "document",
  }),
  documentsController.listDocuments,
);

router.post(
  "/",
  requirePermission(AcademyPermission.DocumentsManage),
  validateBody(registerDocumentSchema),
  auditMutation({
    action: "documents.register",
    resourceType: "document",
  }),
  documentsController.registerDocument,
);

router.get(
  "/:documentId",
  requirePermission(AcademyPermission.DocumentsRead),
  validateParams(documentIdParamsSchema),
  auditAccess({
    action: "documents.read",
    resourceType: "document",
    resourceIdParam: "documentId",
  }),
  documentsController.getDocument,
);

router.post(
  "/:documentId/download-url",
  requirePermission(AcademyPermission.DocumentsRead),
  validateParams(documentIdParamsSchema),
  auditAccess({
    action: "documents.download_url.create",
    resourceType: "document",
    resourceIdParam: "documentId",
  }),
  documentsController.createDownloadUrl,
);

router.put(
  "/:documentId",
  requirePermission(AcademyPermission.DocumentsManage),
  uploadRateLimit,
  academyDocumentUpload,
  validateParams(documentIdParamsSchema),
  auditMutation({
    action: "documents.replace",
    resourceType: "document",
    resourceIdParam: "documentId",
  }),
  documentsController.replaceDocument,
);

router.post(
  "/:documentId/verify",
  requirePermission(AcademyPermission.DocumentsManage),
  validateParams(documentIdParamsSchema),
  validateBody(verifyDocumentSchema),
  auditMutation({
    action: "documents.verify",
    resourceType: "document",
    resourceIdParam: "documentId",
  }),
  documentsController.verifyDocument,
);

router.post(
  "/:documentId/reject",
  requirePermission(AcademyPermission.DocumentsManage),
  validateParams(documentIdParamsSchema),
  validateBody(verifyDocumentSchema),
  auditMutation({
    action: "documents.reject",
    resourceType: "document",
    resourceIdParam: "documentId",
  }),
  documentsController.rejectDocument,
);

router.patch(
  "/:documentId/expiry",
  requirePermission(AcademyPermission.DocumentsManage),
  validateParams(documentIdParamsSchema),
  validateBody(recordExpirySchema),
  auditMutation({
    action: "documents.expiry.record",
    resourceType: "document",
    resourceIdParam: "documentId",
  }),
  documentsController.recordExpiry,
);

router.get(
  "/:documentId/verification-history",
  requirePermission(AcademyPermission.DocumentsRead),
  validateParams(documentIdParamsSchema),
  auditAccess({
    action: "documents.verification_history.read",
    resourceType: "document",
    resourceIdParam: "documentId",
  }),
  documentsController.getVerificationHistory,
);

export default router;
