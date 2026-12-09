import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/calendar-events.schemas.ts";
import { controller } from "../controllers/calendar-events.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CalendarEventsRead), validateQuery(listQuerySchema), auditAccess({ action: "calendar-events.list", resourceType: "calendar-events" }), controller.list);
router.post("/", requirePermission(Permission.CalendarEventsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "calendar-events.create", resourceType: "calendar-events" }), controller.create);
router.get("/:id", requirePermission(Permission.CalendarEventsRead), validateParams(idParamsSchema), auditAccess({ action: "calendar-events.get", resourceType: "calendar-events" }), controller.get);
router.patch("/:id", requirePermission(Permission.CalendarEventsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "calendar-events.update", resourceType: "calendar-events" }), controller.update);

export default router;
