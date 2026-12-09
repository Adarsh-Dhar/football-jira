import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/staff.schemas.ts";
import { controller } from "../controllers/staff.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.StaffRead), validateQuery(listQuerySchema), auditAccess({ action: "staff.list", resourceType: "staff" }), controller.list);
router.post("/", requirePermission(Permission.StaffManage), idempotency(), validateBody(createSchema), auditMutation({ action: "staff.create", resourceType: "staff" }), controller.create);
router.get("/:id", requirePermission(Permission.StaffRead), validateParams(idParamsSchema), auditAccess({ action: "staff.get", resourceType: "staff" }), controller.get);
router.patch("/:id", requirePermission(Permission.StaffManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "staff.update", resourceType: "staff" }), controller.update);

export default router;
