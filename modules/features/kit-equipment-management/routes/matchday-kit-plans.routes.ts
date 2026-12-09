import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/matchday-kit-plans.schemas.ts";
import { controller } from "../controllers/matchday-kit-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MatchdayKitPlansRead), validateQuery(listQuerySchema), auditAccess({ action: "matchday-kit-plans.list", resourceType: "matchday-kit-plans" }), controller.list);
router.post("/", requirePermission(Permission.MatchdayKitPlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "matchday-kit-plans.create", resourceType: "matchday-kit-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.MatchdayKitPlansRead), validateParams(idParamsSchema), auditAccess({ action: "matchday-kit-plans.get", resourceType: "matchday-kit-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.MatchdayKitPlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "matchday-kit-plans.update", resourceType: "matchday-kit-plans" }), controller.update);

export default router;
