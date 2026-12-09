import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/documents.schemas.ts";
import { controller } from "../controllers/documents.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DocumentsRead), validateQuery(listQuerySchema), auditAccess({ action: "documents.list", resourceType: "documents" }), controller.list);
router.post("/", requirePermission(Permission.DocumentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "documents.create", resourceType: "documents" }), controller.create);
router.get("/:id", requirePermission(Permission.DocumentsRead), validateParams(idParamsSchema), auditAccess({ action: "documents.get", resourceType: "documents" }), controller.get);
router.patch("/:id", requirePermission(Permission.DocumentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "documents.update", resourceType: "documents" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.DocumentsApprove), validateParams(idParamsSchema), auditMutation({ action: "documents.approve", resourceType: "documents" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.DocumentsApprove), validateParams(idParamsSchema), auditMutation({ action: "documents.reject", resourceType: "documents" }), controller.reject);

export default router;
