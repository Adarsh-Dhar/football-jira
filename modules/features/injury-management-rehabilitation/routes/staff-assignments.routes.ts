import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/staff-assignments.schemas.ts";
import { controller } from "../controllers/staff-assignments.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.StaffAssignmentsRead), validateQuery(listQuerySchema), auditAccess({ action: "staff-assignments.list", resourceType: "staff-assignments" }), controller.list);
router.post("/", requirePermission(Permission.StaffAssignmentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "staff-assignments.create", resourceType: "staff-assignments" }), controller.create);
router.get("/:id", requirePermission(Permission.StaffAssignmentsRead), validateParams(idParamsSchema), auditAccess({ action: "staff-assignments.get", resourceType: "staff-assignments" }), controller.get);
router.patch("/:id", requirePermission(Permission.StaffAssignmentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "staff-assignments.update", resourceType: "staff-assignments" }), controller.update);

export default router;
