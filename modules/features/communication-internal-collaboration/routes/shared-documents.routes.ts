import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/shared-documents.schemas.ts";
import { controller } from "../controllers/shared-documents.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SharedDocumentsRead), validateQuery(listQuerySchema), auditAccess({ action: "shared-documents.list", resourceType: "shared-documents" }), controller.list);
router.post("/", requirePermission(Permission.SharedDocumentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "shared-documents.create", resourceType: "shared-documents" }), controller.create);
router.get("/:id", requirePermission(Permission.SharedDocumentsRead), validateParams(idParamsSchema), auditAccess({ action: "shared-documents.get", resourceType: "shared-documents" }), controller.get);
router.patch("/:id", requirePermission(Permission.SharedDocumentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "shared-documents.update", resourceType: "shared-documents" }), controller.update);

export default router;
