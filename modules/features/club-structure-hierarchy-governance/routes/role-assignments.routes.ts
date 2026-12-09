import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/role-assignments.schemas.ts";
import { controller } from "../controllers/role-assignments.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RoleAssignmentsRead), validateQuery(listQuerySchema), auditAccess({ action: "role-assignments.list", resourceType: "role-assignments" }), controller.list);
router.post("/", requirePermission(Permission.RoleAssignmentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "role-assignments.create", resourceType: "role-assignments" }), controller.create);
router.get("/:id", requirePermission(Permission.RoleAssignmentsRead), validateParams(idParamsSchema), auditAccess({ action: "role-assignments.get", resourceType: "role-assignments" }), controller.get);
router.patch("/:id", requirePermission(Permission.RoleAssignmentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "role-assignments.update", resourceType: "role-assignments" }), controller.update);

export default router;
