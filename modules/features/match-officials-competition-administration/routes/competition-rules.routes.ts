import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/competition-rules.schemas.ts";
import { controller } from "../controllers/competition-rules.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CompetitionRulesRead), validateQuery(listQuerySchema), auditAccess({ action: "competition-rules.list", resourceType: "competition-rules" }), controller.list);
router.post("/", requirePermission(Permission.CompetitionRulesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "competition-rules.create", resourceType: "competition-rules" }), controller.create);
router.get("/:id", requirePermission(Permission.CompetitionRulesRead), validateParams(idParamsSchema), auditAccess({ action: "competition-rules.get", resourceType: "competition-rules" }), controller.get);
router.patch("/:id", requirePermission(Permission.CompetitionRulesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "competition-rules.update", resourceType: "competition-rules" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.CompetitionRulesApprove), validateParams(idParamsSchema), auditMutation({ action: "competition-rules.approve", resourceType: "competition-rules" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.CompetitionRulesApprove), validateParams(idParamsSchema), auditMutation({ action: "competition-rules.reject", resourceType: "competition-rules" }), controller.reject);

export default router;
