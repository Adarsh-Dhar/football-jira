import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/templates.schemas.ts";
import { controller } from "../controllers/templates.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TemplatesRead), validateQuery(listQuerySchema), auditAccess({ action: "templates.list", resourceType: "templates" }), controller.list);
router.post("/", requirePermission(Permission.TemplatesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "templates.create", resourceType: "templates" }), controller.create);
router.get("/:id", requirePermission(Permission.TemplatesRead), validateParams(idParamsSchema), auditAccess({ action: "templates.get", resourceType: "templates" }), controller.get);
router.patch("/:id", requirePermission(Permission.TemplatesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "templates.update", resourceType: "templates" }), controller.update);

export default router;
