import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/events.schemas.ts";
import { controller } from "../controllers/events.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.EventsRead), validateQuery(listQuerySchema), auditAccess({ action: "events.list", resourceType: "events" }), controller.list);
router.post("/", requirePermission(Permission.EventsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "events.create", resourceType: "events" }), controller.create);
router.get("/:id", requirePermission(Permission.EventsRead), validateParams(idParamsSchema), auditAccess({ action: "events.get", resourceType: "events" }), controller.get);
router.patch("/:id", requirePermission(Permission.EventsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "events.update", resourceType: "events" }), controller.update);

export default router;
