import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/event-types.schemas.ts";
import { controller } from "../controllers/event-types.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.EventTypesRead), validateQuery(listQuerySchema), auditAccess({ action: "event-types.list", resourceType: "event-types" }), controller.list);
router.post("/", requirePermission(Permission.EventTypesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "event-types.create", resourceType: "event-types" }), controller.create);
router.get("/:id", requirePermission(Permission.EventTypesRead), validateParams(idParamsSchema), auditAccess({ action: "event-types.get", resourceType: "event-types" }), controller.get);
router.patch("/:id", requirePermission(Permission.EventTypesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "event-types.update", resourceType: "event-types" }), controller.update);

export default router;
