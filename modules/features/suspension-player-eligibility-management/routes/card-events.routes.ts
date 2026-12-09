import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/card-events.schemas.ts";
import { controller } from "../controllers/card-events.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CardEventsRead), validateQuery(listQuerySchema), auditAccess({ action: "card-events.list", resourceType: "card-events" }), controller.list);
router.post("/", requirePermission(Permission.CardEventsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "card-events.create", resourceType: "card-events" }), controller.create);
router.get("/:id", requirePermission(Permission.CardEventsRead), validateParams(idParamsSchema), auditAccess({ action: "card-events.get", resourceType: "card-events" }), controller.get);
router.patch("/:id", requirePermission(Permission.CardEventsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "card-events.update", resourceType: "card-events" }), controller.update);

export default router;
