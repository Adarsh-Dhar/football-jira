import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/financial-education.schemas.ts";
import { controller } from "../controllers/financial-education.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.FinancialEducationRead), validateQuery(listQuerySchema), auditAccess({ action: "financial-education.list", resourceType: "financial-education" }), controller.list);
router.post("/", requirePermission(Permission.FinancialEducationManage), idempotency(), validateBody(createSchema), auditMutation({ action: "financial-education.create", resourceType: "financial-education" }), controller.create);
router.get("/:id", requirePermission(Permission.FinancialEducationRead), validateParams(idParamsSchema), auditAccess({ action: "financial-education.get", resourceType: "financial-education" }), controller.get);
router.patch("/:id", requirePermission(Permission.FinancialEducationManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "financial-education.update", resourceType: "financial-education" }), controller.update);

export default router;
