import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/org-changes.schemas.ts";
import { controller } from "../controllers/org-changes.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.OrgChangesRead), validateQuery(listQuerySchema), auditAccess({ action: "org-changes.list", resourceType: "org-changes" }), controller.list);
router.post("/", requirePermission(Permission.OrgChangesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "org-changes.create", resourceType: "org-changes" }), controller.create);
router.get("/:id", requirePermission(Permission.OrgChangesRead), validateParams(idParamsSchema), auditAccess({ action: "org-changes.get", resourceType: "org-changes" }), controller.get);
router.patch("/:id", requirePermission(Permission.OrgChangesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "org-changes.update", resourceType: "org-changes" }), controller.update);

export default router;
