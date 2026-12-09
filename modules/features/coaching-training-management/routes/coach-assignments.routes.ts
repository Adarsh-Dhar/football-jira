import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/coach-assignments.schemas.ts";
import { controller } from "../controllers/coach-assignments.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CoachAssignmentsRead), validateQuery(listQuerySchema), auditAccess({ action: "coach-assignments.list", resourceType: "coach-assignments" }), controller.list);
router.post("/", requirePermission(Permission.CoachAssignmentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "coach-assignments.create", resourceType: "coach-assignments" }), controller.create);
router.get("/:id", requirePermission(Permission.CoachAssignmentsRead), validateParams(idParamsSchema), auditAccess({ action: "coach-assignments.get", resourceType: "coach-assignments" }), controller.get);
router.patch("/:id", requirePermission(Permission.CoachAssignmentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "coach-assignments.update", resourceType: "coach-assignments" }), controller.update);

export default router;
