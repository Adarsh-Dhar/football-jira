import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/game-plans.schemas.ts";
import { controller } from "../controllers/game-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.GamePlansRead), validateQuery(listQuerySchema), auditAccess({ action: "game-plans.list", resourceType: "game-plans" }), controller.list);
router.post("/", requirePermission(Permission.GamePlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "game-plans.create", resourceType: "game-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.GamePlansRead), validateParams(idParamsSchema), auditAccess({ action: "game-plans.get", resourceType: "game-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.GamePlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "game-plans.update", resourceType: "game-plans" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.GamePlansApprove), validateParams(idParamsSchema), auditMutation({ action: "game-plans.approve", resourceType: "game-plans" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.GamePlansApprove), validateParams(idParamsSchema), auditMutation({ action: "game-plans.reject", resourceType: "game-plans" }), controller.reject);

export default router;
