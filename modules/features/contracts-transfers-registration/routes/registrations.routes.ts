import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/registrations.schemas.ts";
import { controller } from "../controllers/registrations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RegistrationsRead), validateQuery(listQuerySchema), auditAccess({ action: "registrations.list", resourceType: "registrations" }), controller.list);
router.post("/", requirePermission(Permission.RegistrationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "registrations.create", resourceType: "registrations" }), controller.create);
router.get("/:id", requirePermission(Permission.RegistrationsRead), validateParams(idParamsSchema), auditAccess({ action: "registrations.get", resourceType: "registrations" }), controller.get);
router.patch("/:id", requirePermission(Permission.RegistrationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "registrations.update", resourceType: "registrations" }), controller.update);
router.post("/:id/submit", strictRateLimit, requirePermission(Permission.RegistrationsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "registrations.submit", resourceType: "registrations" }), controller.submit);

export default router;
