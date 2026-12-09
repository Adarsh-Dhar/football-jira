import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/whistleblowing-reports.schemas.ts";
import { controller } from "../controllers/whistleblowing-reports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.WhistleblowingReportsRead), validateQuery(listQuerySchema), auditAccess({ action: "whistleblowing-reports.list", resourceType: "whistleblowing-reports" }), controller.list);
router.post("/", requirePermission(Permission.WhistleblowingReportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "whistleblowing-reports.create", resourceType: "whistleblowing-reports" }), controller.create);
router.get("/:id", requirePermission(Permission.WhistleblowingReportsRead), validateParams(idParamsSchema), auditAccess({ action: "whistleblowing-reports.get", resourceType: "whistleblowing-reports" }), controller.get);
router.patch("/:id", requirePermission(Permission.WhistleblowingReportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "whistleblowing-reports.update", resourceType: "whistleblowing-reports" }), controller.update);

export default router;
