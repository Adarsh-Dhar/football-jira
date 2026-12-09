import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/guests.schemas.ts";
import { controller } from "../controllers/guests.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.GuestsRead), validateQuery(listQuerySchema), auditAccess({ action: "guests.list", resourceType: "guests" }), controller.list);
router.post("/", requirePermission(Permission.GuestsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "guests.create", resourceType: "guests" }), controller.create);
router.get("/:id", requirePermission(Permission.GuestsRead), validateParams(idParamsSchema), auditAccess({ action: "guests.get", resourceType: "guests" }), controller.get);
router.patch("/:id", requirePermission(Permission.GuestsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "guests.update", resourceType: "guests" }), controller.update);

export default router;
