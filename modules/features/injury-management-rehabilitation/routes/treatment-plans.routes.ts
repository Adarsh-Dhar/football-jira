import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/treatment-plans.schemas.ts";
import { controller } from "../controllers/treatment-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TreatmentPlansRead), validateQuery(listQuerySchema), auditAccess({ action: "treatment-plans.list", resourceType: "treatment-plans" }), controller.list);
router.post("/", requirePermission(Permission.TreatmentPlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "treatment-plans.create", resourceType: "treatment-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.TreatmentPlansRead), validateParams(idParamsSchema), auditAccess({ action: "treatment-plans.get", resourceType: "treatment-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.TreatmentPlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "treatment-plans.update", resourceType: "treatment-plans" }), controller.update);

export default router;
