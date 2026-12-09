import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/matchday-cover.schemas.ts";
import { controller } from "../controllers/matchday-cover.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MatchdayCoverRead), validateQuery(listQuerySchema), auditAccess({ action: "matchday-cover.list", resourceType: "matchday-cover" }), controller.list);
router.post("/", requirePermission(Permission.MatchdayCoverManage), idempotency(), validateBody(createSchema), auditMutation({ action: "matchday-cover.create", resourceType: "matchday-cover" }), controller.create);
router.get("/:id", requirePermission(Permission.MatchdayCoverRead), validateParams(idParamsSchema), auditAccess({ action: "matchday-cover.get", resourceType: "matchday-cover" }), controller.get);
router.patch("/:id", requirePermission(Permission.MatchdayCoverManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "matchday-cover.update", resourceType: "matchday-cover" }), controller.update);

export default router;
