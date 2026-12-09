import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/clearances.schemas.ts";
import { controller } from "../controllers/clearances.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ClearancesRead), validateQuery(listQuerySchema), auditAccess({ action: "clearances.list", resourceType: "clearances" }), controller.list);
router.post("/", requirePermission(Permission.ClearancesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "clearances.create", resourceType: "clearances" }), controller.create);
router.get("/:id", requirePermission(Permission.ClearancesRead), validateParams(idParamsSchema), auditAccess({ action: "clearances.get", resourceType: "clearances" }), controller.get);
router.patch("/:id", requirePermission(Permission.ClearancesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "clearances.update", resourceType: "clearances" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.ClearancesApprove), validateParams(idParamsSchema), auditMutation({ action: "clearances.approve", resourceType: "clearances" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.ClearancesApprove), validateParams(idParamsSchema), auditMutation({ action: "clearances.reject", resourceType: "clearances" }), controller.reject);

export default router;
