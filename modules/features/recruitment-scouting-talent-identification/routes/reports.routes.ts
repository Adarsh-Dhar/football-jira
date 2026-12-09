import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/reports.schemas.ts";
import { controller } from "../controllers/reports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ReportsRead), validateQuery(listQuerySchema), auditAccess({ action: "reports.list", resourceType: "reports" }), controller.list);
router.post("/", requirePermission(Permission.ReportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "reports.create", resourceType: "reports" }), controller.create);
router.get("/:id", requirePermission(Permission.ReportsRead), validateParams(idParamsSchema), auditAccess({ action: "reports.get", resourceType: "reports" }), controller.get);
router.patch("/:id", requirePermission(Permission.ReportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "reports.update", resourceType: "reports" }), controller.update);

export default router;
