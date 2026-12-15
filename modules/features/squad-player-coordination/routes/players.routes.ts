import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/players.schemas.ts";
import { controller } from "../controllers/players.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.PlayersRead), validateQuery(listQuerySchema), auditAccess({ action: "players.list", resourceType: "players" }), controller.list);
router.post("/", requirePermission(Permission.PlayersManage), idempotency(), validateBody(createSchema), auditMutation({ action: "players.create", resourceType: "players" }), controller.create);
router.get("/:id/profile", requirePermission(Permission.PlayersRead), validateParams(idParamsSchema), auditAccess({ action: "players.profile", resourceType: "players" }), controller.profile);
router.get("/:id", requirePermission(Permission.PlayersRead), validateParams(idParamsSchema), auditAccess({ action: "players.get", resourceType: "players" }), controller.get);
router.patch("/:id", requirePermission(Permission.PlayersManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "players.update", resourceType: "players" }), controller.update);

export default router;
