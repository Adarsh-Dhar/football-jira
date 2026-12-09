import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/impact-assessments.schemas.ts";
import { controller } from "../controllers/impact-assessments.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ImpactAssessmentsRead), validateQuery(listQuerySchema), auditAccess({ action: "impact-assessments.list", resourceType: "impact-assessments" }), controller.list);
router.post("/", requirePermission(Permission.ImpactAssessmentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "impact-assessments.create", resourceType: "impact-assessments" }), controller.create);
router.get("/:id", requirePermission(Permission.ImpactAssessmentsRead), validateParams(idParamsSchema), auditAccess({ action: "impact-assessments.get", resourceType: "impact-assessments" }), controller.get);
router.patch("/:id", requirePermission(Permission.ImpactAssessmentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "impact-assessments.update", resourceType: "impact-assessments" }), controller.update);

export default router;
