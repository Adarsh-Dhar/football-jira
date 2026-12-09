import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/sanctions.schemas.ts";
import { controller } from "../controllers/sanctions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SanctionsRead), validateQuery(listQuerySchema), auditAccess({ action: "sanctions.list", resourceType: "sanctions" }), controller.list);
router.post("/", requirePermission(Permission.SanctionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "sanctions.create", resourceType: "sanctions" }), controller.create);
router.get("/:id", requirePermission(Permission.SanctionsRead), validateParams(idParamsSchema), auditAccess({ action: "sanctions.get", resourceType: "sanctions" }), controller.get);
router.patch("/:id", requirePermission(Permission.SanctionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "sanctions.update", resourceType: "sanctions" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.SanctionsApprove), validateParams(idParamsSchema), auditMutation({ action: "sanctions.approve", resourceType: "sanctions" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.SanctionsApprove), validateParams(idParamsSchema), auditMutation({ action: "sanctions.reject", resourceType: "sanctions" }), controller.reject);

export default router;
