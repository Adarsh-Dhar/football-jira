import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/readiness-checklists.schemas.ts";
import { controller } from "../controllers/readiness-checklists.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ReadinessChecklistsRead), validateQuery(listQuerySchema), auditAccess({ action: "readiness-checklists.list", resourceType: "readiness-checklists" }), controller.list);
router.post("/", requirePermission(Permission.ReadinessChecklistsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "readiness-checklists.create", resourceType: "readiness-checklists" }), controller.create);
router.get("/:id", requirePermission(Permission.ReadinessChecklistsRead), validateParams(idParamsSchema), auditAccess({ action: "readiness-checklists.get", resourceType: "readiness-checklists" }), controller.get);
router.patch("/:id", requirePermission(Permission.ReadinessChecklistsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "readiness-checklists.update", resourceType: "readiness-checklists" }), controller.update);

export default router;
