import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/sanction-notifications.schemas.ts";
import { controller } from "../controllers/sanction-notifications.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SanctionNotificationsRead), validateQuery(listQuerySchema), auditAccess({ action: "sanction-notifications.list", resourceType: "sanction-notifications" }), controller.list);
router.post("/", requirePermission(Permission.SanctionNotificationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "sanction-notifications.create", resourceType: "sanction-notifications" }), controller.create);
router.get("/:id", requirePermission(Permission.SanctionNotificationsRead), validateParams(idParamsSchema), auditAccess({ action: "sanction-notifications.get", resourceType: "sanction-notifications" }), controller.get);
router.patch("/:id", requirePermission(Permission.SanctionNotificationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "sanction-notifications.update", resourceType: "sanction-notifications" }), controller.update);

export default router;
