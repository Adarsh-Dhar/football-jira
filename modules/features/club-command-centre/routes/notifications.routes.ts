import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/notifications.schemas.ts";
import { controller } from "../controllers/notifications.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.NotificationsRead), validateQuery(listQuerySchema), auditAccess({ action: "notifications.list", resourceType: "notifications" }), controller.list);
router.post("/", requirePermission(Permission.NotificationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "notifications.create", resourceType: "notifications" }), controller.create);
router.get("/:id", requirePermission(Permission.NotificationsRead), validateParams(idParamsSchema), auditAccess({ action: "notifications.get", resourceType: "notifications" }), controller.get);
router.patch("/:id", requirePermission(Permission.NotificationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "notifications.update", resourceType: "notifications" }), controller.update);

export default router;
