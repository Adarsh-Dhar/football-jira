import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/exemptions.schemas.ts";
import { controller } from "../controllers/exemptions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ExemptionsRead), validateQuery(listQuerySchema), auditAccess({ action: "exemptions.list", resourceType: "exemptions" }), controller.list);
router.post("/", requirePermission(Permission.ExemptionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "exemptions.create", resourceType: "exemptions" }), controller.create);
router.get("/:id", requirePermission(Permission.ExemptionsRead), validateParams(idParamsSchema), auditAccess({ action: "exemptions.get", resourceType: "exemptions" }), controller.get);
router.patch("/:id", requirePermission(Permission.ExemptionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "exemptions.update", resourceType: "exemptions" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.ExemptionsApprove), validateParams(idParamsSchema), auditMutation({ action: "exemptions.approve", resourceType: "exemptions" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.ExemptionsApprove), validateParams(idParamsSchema), auditMutation({ action: "exemptions.reject", resourceType: "exemptions" }), controller.reject);

export default router;
