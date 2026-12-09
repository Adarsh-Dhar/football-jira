import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/shifts.schemas.ts";
import { controller } from "../controllers/shifts.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ShiftsRead), validateQuery(listQuerySchema), auditAccess({ action: "shifts.list", resourceType: "shifts" }), controller.list);
router.post("/", requirePermission(Permission.ShiftsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "shifts.create", resourceType: "shifts" }), controller.create);
router.get("/:id", requirePermission(Permission.ShiftsRead), validateParams(idParamsSchema), auditAccess({ action: "shifts.get", resourceType: "shifts" }), controller.get);
router.patch("/:id", requirePermission(Permission.ShiftsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "shifts.update", resourceType: "shifts" }), controller.update);

export default router;
