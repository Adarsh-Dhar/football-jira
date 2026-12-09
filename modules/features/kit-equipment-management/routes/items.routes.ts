import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/items.schemas.ts";
import { controller } from "../controllers/items.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ItemsRead), validateQuery(listQuerySchema), auditAccess({ action: "items.list", resourceType: "items" }), controller.list);
router.post("/", requirePermission(Permission.ItemsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "items.create", resourceType: "items" }), controller.create);
router.get("/:id", requirePermission(Permission.ItemsRead), validateParams(idParamsSchema), auditAccess({ action: "items.get", resourceType: "items" }), controller.get);
router.patch("/:id", requirePermission(Permission.ItemsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "items.update", resourceType: "items" }), controller.update);

export default router;
