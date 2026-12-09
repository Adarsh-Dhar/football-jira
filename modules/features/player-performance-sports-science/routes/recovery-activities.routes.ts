import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/recovery-activities.schemas.ts";
import { controller } from "../controllers/recovery-activities.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RecoveryActivitiesRead), validateQuery(listQuerySchema), auditAccess({ action: "recovery-activities.list", resourceType: "recovery-activities" }), controller.list);
router.post("/", requirePermission(Permission.RecoveryActivitiesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "recovery-activities.create", resourceType: "recovery-activities" }), controller.create);
router.get("/:id", requirePermission(Permission.RecoveryActivitiesRead), validateParams(idParamsSchema), auditAccess({ action: "recovery-activities.get", resourceType: "recovery-activities" }), controller.get);
router.patch("/:id", requirePermission(Permission.RecoveryActivitiesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "recovery-activities.update", resourceType: "recovery-activities" }), controller.update);

export default router;
