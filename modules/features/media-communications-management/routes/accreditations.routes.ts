import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/accreditations.schemas.ts";
import { controller } from "../controllers/accreditations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AccreditationsRead), validateQuery(listQuerySchema), auditAccess({ action: "accreditations.list", resourceType: "accreditations" }), controller.list);
router.post("/", requirePermission(Permission.AccreditationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "accreditations.create", resourceType: "accreditations" }), controller.create);
router.get("/:id", requirePermission(Permission.AccreditationsRead), validateParams(idParamsSchema), auditAccess({ action: "accreditations.get", resourceType: "accreditations" }), controller.get);
router.patch("/:id", requirePermission(Permission.AccreditationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "accreditations.update", resourceType: "accreditations" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.AccreditationsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "accreditations.approve", resourceType: "accreditations" }), controller.approve);

export default router;
