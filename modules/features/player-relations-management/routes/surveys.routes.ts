import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/surveys.schemas.ts";
import { controller } from "../controllers/surveys.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SurveysRead), validateQuery(listQuerySchema), auditAccess({ action: "surveys.list", resourceType: "surveys" }), controller.list);
router.post("/", requirePermission(Permission.SurveysManage), idempotency(), validateBody(createSchema), auditMutation({ action: "surveys.create", resourceType: "surveys" }), controller.create);
router.get("/:id", requirePermission(Permission.SurveysRead), validateParams(idParamsSchema), auditAccess({ action: "surveys.get", resourceType: "surveys" }), controller.get);
router.patch("/:id", requirePermission(Permission.SurveysManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "surveys.update", resourceType: "surveys" }), controller.update);

export default router;
