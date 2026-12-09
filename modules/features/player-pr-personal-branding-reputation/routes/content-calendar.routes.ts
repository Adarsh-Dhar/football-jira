import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/content-calendar.schemas.ts";
import { controller } from "../controllers/content-calendar.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ContentCalendarRead), validateQuery(listQuerySchema), auditAccess({ action: "content-calendar.list", resourceType: "content-calendar" }), controller.list);
router.post("/", requirePermission(Permission.ContentCalendarManage), idempotency(), validateBody(createSchema), auditMutation({ action: "content-calendar.create", resourceType: "content-calendar" }), controller.create);
router.get("/:id", requirePermission(Permission.ContentCalendarRead), validateParams(idParamsSchema), auditAccess({ action: "content-calendar.get", resourceType: "content-calendar" }), controller.get);
router.patch("/:id", requirePermission(Permission.ContentCalendarManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "content-calendar.update", resourceType: "content-calendar" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.ContentCalendarApprove), validateParams(idParamsSchema), auditMutation({ action: "content-calendar.approve", resourceType: "content-calendar" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.ContentCalendarApprove), validateParams(idParamsSchema), auditMutation({ action: "content-calendar.reject", resourceType: "content-calendar" }), controller.reject);

export default router;
