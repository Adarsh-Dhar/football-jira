import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/roles.schemas.ts";
import { controller } from "../controllers/roles.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RolesRead), validateQuery(listQuerySchema), auditAccess({ action: "roles.list", resourceType: "roles" }), controller.list);
router.post("/", requirePermission(Permission.RolesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "roles.create", resourceType: "roles" }), controller.create);
router.get("/:id", requirePermission(Permission.RolesRead), validateParams(idParamsSchema), auditAccess({ action: "roles.get", resourceType: "roles" }), controller.get);
router.patch("/:id", requirePermission(Permission.RolesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "roles.update", resourceType: "roles" }), controller.update);

export default router;
