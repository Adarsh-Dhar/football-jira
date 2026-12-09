import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/performance-reports.schemas.ts";
import { controller } from "../controllers/performance-reports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.PerformanceReportsRead), validateQuery(listQuerySchema), auditAccess({ action: "performance-reports.list", resourceType: "performance-reports" }), controller.list);
router.post("/", requirePermission(Permission.PerformanceReportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "performance-reports.create", resourceType: "performance-reports" }), controller.create);
router.get("/:id", requirePermission(Permission.PerformanceReportsRead), validateParams(idParamsSchema), auditAccess({ action: "performance-reports.get", resourceType: "performance-reports" }), controller.get);
router.patch("/:id", requirePermission(Permission.PerformanceReportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "performance-reports.update", resourceType: "performance-reports" }), controller.update);

export default router;
