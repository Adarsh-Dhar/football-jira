import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/matchday-catering.schemas.ts";
import { controller } from "../controllers/matchday-catering.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MatchdayCateringRead), validateQuery(listQuerySchema), auditAccess({ action: "matchday-catering.list", resourceType: "matchday-catering" }), controller.list);
router.post("/", requirePermission(Permission.MatchdayCateringManage), idempotency(), validateBody(createSchema), auditMutation({ action: "matchday-catering.create", resourceType: "matchday-catering" }), controller.create);
router.get("/:id", requirePermission(Permission.MatchdayCateringRead), validateParams(idParamsSchema), auditAccess({ action: "matchday-catering.get", resourceType: "matchday-catering" }), controller.get);
router.patch("/:id", requirePermission(Permission.MatchdayCateringManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "matchday-catering.update", resourceType: "matchday-catering" }), controller.update);

export default router;
