import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/document-versions.schemas.ts";
import { controller } from "../controllers/document-versions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DocumentVersionsRead), validateQuery(listQuerySchema), auditAccess({ action: "document-versions.list", resourceType: "document-versions" }), controller.list);
router.post("/", requirePermission(Permission.DocumentVersionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "document-versions.create", resourceType: "document-versions" }), controller.create);
router.get("/:id", requirePermission(Permission.DocumentVersionsRead), validateParams(idParamsSchema), auditAccess({ action: "document-versions.get", resourceType: "document-versions" }), controller.get);
router.patch("/:id", requirePermission(Permission.DocumentVersionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "document-versions.update", resourceType: "document-versions" }), controller.update);

export default router;
