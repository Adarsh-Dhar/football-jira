import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/rsvps.schemas.ts";
import { controller } from "../controllers/rsvps.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RsvpsRead), validateQuery(listQuerySchema), auditAccess({ action: "rsvps.list", resourceType: "rsvps" }), controller.list);
router.post("/", requirePermission(Permission.RsvpsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "rsvps.create", resourceType: "rsvps" }), controller.create);
router.get("/:id", requirePermission(Permission.RsvpsRead), validateParams(idParamsSchema), auditAccess({ action: "rsvps.get", resourceType: "rsvps" }), controller.get);
router.patch("/:id", requirePermission(Permission.RsvpsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "rsvps.update", resourceType: "rsvps" }), controller.update);

export default router;
