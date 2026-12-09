import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/menus.schemas.ts";
import { controller } from "../controllers/menus.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MenusRead), validateQuery(listQuerySchema), auditAccess({ action: "menus.list", resourceType: "menus" }), controller.list);
router.post("/", requirePermission(Permission.MenusManage), idempotency(), validateBody(createSchema), auditMutation({ action: "menus.create", resourceType: "menus" }), controller.create);
router.get("/:id", requirePermission(Permission.MenusRead), validateParams(idParamsSchema), auditAccess({ action: "menus.get", resourceType: "menus" }), controller.get);
router.patch("/:id", requirePermission(Permission.MenusManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "menus.update", resourceType: "menus" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.MenusApprove), validateParams(idParamsSchema), auditMutation({ action: "menus.approve", resourceType: "menus" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.MenusApprove), validateParams(idParamsSchema), auditMutation({ action: "menus.reject", resourceType: "menus" }), controller.reject);

export default router;
