import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/availability-feed.schemas.ts";
import { controller } from "../controllers/availability-feed.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AvailabilityFeedRead), validateQuery(listQuerySchema), auditAccess({ action: "availability-feed.list", resourceType: "availability-feed" }), controller.list);
router.post("/", requirePermission(Permission.AvailabilityFeedManage), idempotency(), validateBody(createSchema), auditMutation({ action: "availability-feed.create", resourceType: "availability-feed" }), controller.create);
router.get("/:id", requirePermission(Permission.AvailabilityFeedRead), validateParams(idParamsSchema), auditAccess({ action: "availability-feed.get", resourceType: "availability-feed" }), controller.get);
router.patch("/:id", requirePermission(Permission.AvailabilityFeedManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "availability-feed.update", resourceType: "availability-feed" }), controller.update);

export default router;
