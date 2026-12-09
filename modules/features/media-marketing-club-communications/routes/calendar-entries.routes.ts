import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/calendar-entries.schemas.ts";
import { controller } from "../controllers/calendar-entries.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CalendarEntriesRead), validateQuery(listQuerySchema), auditAccess({ action: "calendar-entries.list", resourceType: "calendar-entries" }), controller.list);
router.post("/", requirePermission(Permission.CalendarEntriesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "calendar-entries.create", resourceType: "calendar-entries" }), controller.create);
router.get("/:id", requirePermission(Permission.CalendarEntriesRead), validateParams(idParamsSchema), auditAccess({ action: "calendar-entries.get", resourceType: "calendar-entries" }), controller.get);
router.patch("/:id", requirePermission(Permission.CalendarEntriesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "calendar-entries.update", resourceType: "calendar-entries" }), controller.update);

export default router;
