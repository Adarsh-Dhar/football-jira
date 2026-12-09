import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/change-events.schemas.ts";
import { controller } from "../controllers/change-events.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ChangeEventsRead), validateQuery(listQuerySchema), auditAccess({ action: "change-events.list", resourceType: "change-events" }), controller.list);
router.post("/", requirePermission(Permission.ChangeEventsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "change-events.create", resourceType: "change-events" }), controller.create);
router.get("/:id", requirePermission(Permission.ChangeEventsRead), validateParams(idParamsSchema), auditAccess({ action: "change-events.get", resourceType: "change-events" }), controller.get);
router.patch("/:id", requirePermission(Permission.ChangeEventsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "change-events.update", resourceType: "change-events" }), controller.update);

export default router;
