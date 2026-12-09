import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/travel-safety-plans.schemas.ts";
import { controller } from "../controllers/travel-safety-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TravelSafetyPlansRead), validateQuery(listQuerySchema), auditAccess({ action: "travel-safety-plans.list", resourceType: "travel-safety-plans" }), controller.list);
router.post("/", requirePermission(Permission.TravelSafetyPlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "travel-safety-plans.create", resourceType: "travel-safety-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.TravelSafetyPlansRead), validateParams(idParamsSchema), auditAccess({ action: "travel-safety-plans.get", resourceType: "travel-safety-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.TravelSafetyPlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "travel-safety-plans.update", resourceType: "travel-safety-plans" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.TravelSafetyPlansApprove), validateParams(idParamsSchema), auditMutation({ action: "travel-safety-plans.approve", resourceType: "travel-safety-plans" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.TravelSafetyPlansApprove), validateParams(idParamsSchema), auditMutation({ action: "travel-safety-plans.reject", resourceType: "travel-safety-plans" }), controller.reject);

export default router;
