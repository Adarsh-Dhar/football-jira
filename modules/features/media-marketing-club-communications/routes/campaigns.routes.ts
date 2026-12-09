import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/campaigns.schemas.ts";
import { controller } from "../controllers/campaigns.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CampaignsRead), validateQuery(listQuerySchema), auditAccess({ action: "campaigns.list", resourceType: "campaigns" }), controller.list);
router.post("/", requirePermission(Permission.CampaignsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "campaigns.create", resourceType: "campaigns" }), controller.create);
router.get("/:id", requirePermission(Permission.CampaignsRead), validateParams(idParamsSchema), auditAccess({ action: "campaigns.get", resourceType: "campaigns" }), controller.get);
router.patch("/:id", requirePermission(Permission.CampaignsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "campaigns.update", resourceType: "campaigns" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.CampaignsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "campaigns.approve", resourceType: "campaigns" }), controller.approve);

export default router;
