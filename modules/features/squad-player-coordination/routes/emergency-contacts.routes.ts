import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/emergency-contacts.schemas.ts";
import { controller } from "../controllers/emergency-contacts.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.EmergencyContactsRead), validateQuery(listQuerySchema), auditAccess({ action: "emergency-contacts.list", resourceType: "emergency-contacts" }), controller.list);
router.post("/", requirePermission(Permission.EmergencyContactsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "emergency-contacts.create", resourceType: "emergency-contacts" }), controller.create);
router.get("/:id", requirePermission(Permission.EmergencyContactsRead), validateParams(idParamsSchema), auditAccess({ action: "emergency-contacts.get", resourceType: "emergency-contacts" }), controller.get);
router.patch("/:id", requirePermission(Permission.EmergencyContactsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "emergency-contacts.update", resourceType: "emergency-contacts" }), controller.update);

export default router;
