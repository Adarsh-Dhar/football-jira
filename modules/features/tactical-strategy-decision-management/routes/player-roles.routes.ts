import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/player-roles.schemas.ts";
import { controller } from "../controllers/player-roles.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.PlayerRolesRead), validateQuery(listQuerySchema), auditAccess({ action: "player-roles.list", resourceType: "player-roles" }), controller.list);
router.post("/", requirePermission(Permission.PlayerRolesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "player-roles.create", resourceType: "player-roles" }), controller.create);
router.get("/:id", requirePermission(Permission.PlayerRolesRead), validateParams(idParamsSchema), auditAccess({ action: "player-roles.get", resourceType: "player-roles" }), controller.get);
router.patch("/:id", requirePermission(Permission.PlayerRolesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "player-roles.update", resourceType: "player-roles" }), controller.update);

export default router;
