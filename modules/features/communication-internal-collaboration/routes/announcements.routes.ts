import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/announcements.schemas.ts";
import { controller } from "../controllers/announcements.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AnnouncementsRead), validateQuery(listQuerySchema), auditAccess({ action: "announcements.list", resourceType: "announcements" }), controller.list);
router.post("/", requirePermission(Permission.AnnouncementsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "announcements.create", resourceType: "announcements" }), controller.create);
router.get("/:id", requirePermission(Permission.AnnouncementsRead), validateParams(idParamsSchema), auditAccess({ action: "announcements.get", resourceType: "announcements" }), controller.get);
router.patch("/:id", requirePermission(Permission.AnnouncementsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "announcements.update", resourceType: "announcements" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.AnnouncementsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "announcements.approve", resourceType: "announcements" }), controller.approve);
router.post("/:id/publish", strictRateLimit, requirePermission(Permission.AnnouncementsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "announcements.publish", resourceType: "announcements" }), controller.publish);

export default router;
