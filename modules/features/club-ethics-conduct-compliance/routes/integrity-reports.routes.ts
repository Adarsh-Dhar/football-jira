import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/integrity-reports.schemas.ts";
import { controller } from "../controllers/integrity-reports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.IntegrityReportsRead), validateQuery(listQuerySchema), auditAccess({ action: "integrity-reports.list", resourceType: "integrity-reports" }), controller.list);
router.post("/", requirePermission(Permission.IntegrityReportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "integrity-reports.create", resourceType: "integrity-reports" }), controller.create);
router.get("/:id", requirePermission(Permission.IntegrityReportsRead), validateParams(idParamsSchema), auditAccess({ action: "integrity-reports.get", resourceType: "integrity-reports" }), controller.get);
router.patch("/:id", requirePermission(Permission.IntegrityReportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "integrity-reports.update", resourceType: "integrity-reports" }), controller.update);

export default router;
