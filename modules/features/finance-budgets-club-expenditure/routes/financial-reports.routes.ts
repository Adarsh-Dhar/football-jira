import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/financial-reports.schemas.ts";
import { controller } from "../controllers/financial-reports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.FinancialReportsRead), validateQuery(listQuerySchema), auditAccess({ action: "financial-reports.list", resourceType: "financial-reports" }), controller.list);
router.post("/", requirePermission(Permission.FinancialReportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "financial-reports.create", resourceType: "financial-reports" }), controller.create);
router.get("/:id", requirePermission(Permission.FinancialReportsRead), validateParams(idParamsSchema), auditAccess({ action: "financial-reports.get", resourceType: "financial-reports" }), controller.get);
router.patch("/:id", requirePermission(Permission.FinancialReportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "financial-reports.update", resourceType: "financial-reports" }), controller.update);
router.post("/:id/generate", strictRateLimit, requirePermission(Permission.FinancialReportsManage), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "financial-reports.generate", resourceType: "financial-reports" }), controller.generate);

export default router;
