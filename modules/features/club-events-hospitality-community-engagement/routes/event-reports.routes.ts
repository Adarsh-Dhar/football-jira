import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/event-reports.schemas.ts";
import { controller } from "../controllers/event-reports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.EventReportsRead), validateQuery(listQuerySchema), auditAccess({ action: "event-reports.list", resourceType: "event-reports" }), controller.list);
router.post("/", requirePermission(Permission.EventReportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "event-reports.create", resourceType: "event-reports" }), controller.create);
router.get("/:id", requirePermission(Permission.EventReportsRead), validateParams(idParamsSchema), auditAccess({ action: "event-reports.get", resourceType: "event-reports" }), controller.get);
router.patch("/:id", requirePermission(Permission.EventReportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "event-reports.update", resourceType: "event-reports" }), controller.update);

export default router;
