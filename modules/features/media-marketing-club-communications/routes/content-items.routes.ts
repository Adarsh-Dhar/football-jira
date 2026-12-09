import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/content-items.schemas.ts";
import { controller } from "../controllers/content-items.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ContentItemsRead), validateQuery(listQuerySchema), auditAccess({ action: "content-items.list", resourceType: "content-items" }), controller.list);
router.post("/", requirePermission(Permission.ContentItemsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "content-items.create", resourceType: "content-items" }), controller.create);
router.get("/:id", requirePermission(Permission.ContentItemsRead), validateParams(idParamsSchema), auditAccess({ action: "content-items.get", resourceType: "content-items" }), controller.get);
router.patch("/:id", requirePermission(Permission.ContentItemsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "content-items.update", resourceType: "content-items" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.ContentItemsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "content-items.approve", resourceType: "content-items" }), controller.approve);
router.post("/:id/publish", strictRateLimit, requirePermission(Permission.ContentItemsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "content-items.publish", resourceType: "content-items" }), controller.publish);

export default router;
