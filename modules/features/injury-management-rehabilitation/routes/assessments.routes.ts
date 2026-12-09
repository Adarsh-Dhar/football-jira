import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/assessments.schemas.ts";
import { controller } from "../controllers/assessments.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AssessmentsRead), validateQuery(listQuerySchema), auditAccess({ action: "assessments.list", resourceType: "assessments" }), controller.list);
router.post("/", requirePermission(Permission.AssessmentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "assessments.create", resourceType: "assessments" }), controller.create);
router.get("/:id", requirePermission(Permission.AssessmentsRead), validateParams(idParamsSchema), auditAccess({ action: "assessments.get", resourceType: "assessments" }), controller.get);
router.patch("/:id", requirePermission(Permission.AssessmentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "assessments.update", resourceType: "assessments" }), controller.update);

export default router;
