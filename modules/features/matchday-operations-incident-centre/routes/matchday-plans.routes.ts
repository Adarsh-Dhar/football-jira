import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/matchday-plans.schemas.ts";
import { controller } from "../controllers/matchday-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MatchdayPlansRead), validateQuery(listQuerySchema), auditAccess({ action: "matchday-plans.list", resourceType: "matchday-plans" }), controller.list);
router.post("/", requirePermission(Permission.MatchdayPlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "matchday-plans.create", resourceType: "matchday-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.MatchdayPlansRead), validateParams(idParamsSchema), auditAccess({ action: "matchday-plans.get", resourceType: "matchday-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.MatchdayPlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "matchday-plans.update", resourceType: "matchday-plans" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.MatchdayPlansApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "matchday-plans.approve", resourceType: "matchday-plans" }), controller.approve);

export default router;
