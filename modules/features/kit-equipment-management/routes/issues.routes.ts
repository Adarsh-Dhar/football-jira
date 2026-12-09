import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/issues.schemas.ts";
import { controller } from "../controllers/issues.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.IssuesRead), validateQuery(listQuerySchema), auditAccess({ action: "issues.list", resourceType: "issues" }), controller.list);
router.post("/", requirePermission(Permission.IssuesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "issues.create", resourceType: "issues" }), controller.create);
router.get("/:id", requirePermission(Permission.IssuesRead), validateParams(idParamsSchema), auditAccess({ action: "issues.get", resourceType: "issues" }), controller.get);
router.patch("/:id", requirePermission(Permission.IssuesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "issues.update", resourceType: "issues" }), controller.update);

export default router;
