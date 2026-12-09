import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/admin-reports.schemas.ts";
import { controller } from "../controllers/admin-reports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AdminReportsRead), validateQuery(listQuerySchema), auditAccess({ action: "admin-reports.list", resourceType: "admin-reports" }), controller.list);
router.post("/", requirePermission(Permission.AdminReportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "admin-reports.create", resourceType: "admin-reports" }), controller.create);
router.get("/:id", requirePermission(Permission.AdminReportsRead), validateParams(idParamsSchema), auditAccess({ action: "admin-reports.get", resourceType: "admin-reports" }), controller.get);
router.patch("/:id", requirePermission(Permission.AdminReportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "admin-reports.update", resourceType: "admin-reports" }), controller.update);

export default router;
