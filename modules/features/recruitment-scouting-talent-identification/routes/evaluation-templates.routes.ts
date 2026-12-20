import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requireAnyPermission, requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import {
  createSchema,
  idParamsSchema,
  listQuerySchema,
  positionQuerySchema,
  updateSchema,
} from "../schemas/evaluation-templates.schemas.ts";
import { controller } from "../controllers/evaluation-templates.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

// Scouts read and use active templates; only administrators and
// head scouts manage them.
router.get("/", requirePermission(Permission.EvaluationTemplatesRead), validateQuery(listQuerySchema), auditAccess({ action: "evaluation-templates.list", resourceType: "evaluation-templates" }), controller.list);
router.get("/resolve", requirePermission(Permission.EvaluationTemplatesRead), validateQuery(positionQuerySchema), auditAccess({ action: "evaluation-templates.resolve", resourceType: "evaluation-templates" }), controller.resolveForPosition);
router.get("/:id", requirePermission(Permission.EvaluationTemplatesRead), validateParams(idParamsSchema), auditAccess({ action: "evaluation-templates.get", resourceType: "evaluation-templates" }), controller.get);
router.post("/", requirePermission(Permission.EvaluationTemplatesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "evaluation-templates.create", resourceType: "evaluation-templates" }), controller.create);
router.patch("/:id", requirePermission(Permission.EvaluationTemplatesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "evaluation-templates.update", resourceType: "evaluation-templates" }), controller.update);
router.post("/:id/activate", requirePermission(Permission.EvaluationTemplatesManage), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "evaluation-templates.activate", resourceType: "evaluation-templates" }), controller.activate);

export default router;
