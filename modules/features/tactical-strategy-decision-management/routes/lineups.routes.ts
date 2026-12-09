import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/lineups.schemas.ts";
import { controller } from "../controllers/lineups.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.LineupsRead), validateQuery(listQuerySchema), auditAccess({ action: "lineups.list", resourceType: "lineups" }), controller.list);
router.post("/", requirePermission(Permission.LineupsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "lineups.create", resourceType: "lineups" }), controller.create);
router.get("/:id", requirePermission(Permission.LineupsRead), validateParams(idParamsSchema), auditAccess({ action: "lineups.get", resourceType: "lineups" }), controller.get);
router.patch("/:id", requirePermission(Permission.LineupsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "lineups.update", resourceType: "lineups" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.LineupsApprove), validateParams(idParamsSchema), auditMutation({ action: "lineups.approve", resourceType: "lineups" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.LineupsApprove), validateParams(idParamsSchema), auditMutation({ action: "lineups.reject", resourceType: "lineups" }), controller.reject);

export default router;
