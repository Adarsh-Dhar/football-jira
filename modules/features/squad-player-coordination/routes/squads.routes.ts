import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/squads.schemas.ts";
import { controller } from "../controllers/squads.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SquadsRead), validateQuery(listQuerySchema), auditAccess({ action: "squads.list", resourceType: "squads" }), controller.list);
router.post("/", requirePermission(Permission.SquadsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "squads.create", resourceType: "squads" }), controller.create);
router.get("/:id", requirePermission(Permission.SquadsRead), validateParams(idParamsSchema), auditAccess({ action: "squads.get", resourceType: "squads" }), controller.get);
router.patch("/:id", requirePermission(Permission.SquadsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "squads.update", resourceType: "squads" }), controller.update);

export default router;
