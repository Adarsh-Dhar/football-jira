import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/survey-responses.schemas.ts";
import { controller } from "../controllers/survey-responses.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SurveyResponsesRead), validateQuery(listQuerySchema), auditAccess({ action: "survey-responses.list", resourceType: "survey-responses" }), controller.list);
router.post("/", requirePermission(Permission.SurveyResponsesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "survey-responses.create", resourceType: "survey-responses" }), controller.create);
router.get("/:id", requirePermission(Permission.SurveyResponsesRead), validateParams(idParamsSchema), auditAccess({ action: "survey-responses.get", resourceType: "survey-responses" }), controller.get);
router.patch("/:id", requirePermission(Permission.SurveyResponsesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "survey-responses.update", resourceType: "survey-responses" }), controller.update);

export default router;
