import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/calendars.schemas.ts";
import { controller } from "../controllers/calendars.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CalendarsRead), validateQuery(listQuerySchema), auditAccess({ action: "calendars.list", resourceType: "calendars" }), controller.list);
router.post("/", requirePermission(Permission.CalendarsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "calendars.create", resourceType: "calendars" }), controller.create);
router.get("/:id", requirePermission(Permission.CalendarsRead), validateParams(idParamsSchema), auditAccess({ action: "calendars.get", resourceType: "calendars" }), controller.get);
router.patch("/:id", requirePermission(Permission.CalendarsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "calendars.update", resourceType: "calendars" }), controller.update);

export default router;
