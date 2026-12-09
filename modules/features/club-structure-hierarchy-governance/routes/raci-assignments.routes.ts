import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/raci-assignments.schemas.ts";
import { controller } from "../controllers/raci-assignments.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RaciAssignmentsRead), validateQuery(listQuerySchema), auditAccess({ action: "raci-assignments.list", resourceType: "raci-assignments" }), controller.list);
router.post("/", requirePermission(Permission.RaciAssignmentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "raci-assignments.create", resourceType: "raci-assignments" }), controller.create);
router.get("/:id", requirePermission(Permission.RaciAssignmentsRead), validateParams(idParamsSchema), auditAccess({ action: "raci-assignments.get", resourceType: "raci-assignments" }), controller.get);
router.patch("/:id", requirePermission(Permission.RaciAssignmentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "raci-assignments.update", resourceType: "raci-assignments" }), controller.update);

export default router;
