import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, negotiationEntrySchema, rejectSchema, updateSchema } from "../schemas/transfers.schemas.ts";
import { controller } from "../controllers/transfers.controller.ts";
import { negotiationController } from "../controllers/negotiations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TransfersRead), validateQuery(listQuerySchema), auditAccess({ action: "transfers.list", resourceType: "transfers" }), controller.list);
router.post("/", requirePermission(Permission.TransfersManage), idempotency(), validateBody(createSchema), auditMutation({ action: "transfers.create", resourceType: "transfers" }), controller.create);
router.get("/:id", requirePermission(Permission.TransfersRead), validateParams(idParamsSchema), auditAccess({ action: "transfers.get", resourceType: "transfers" }), controller.get);
router.patch("/:id", requirePermission(Permission.TransfersManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "transfers.update", resourceType: "transfers" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.TransfersApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "transfers.approve", resourceType: "transfers" }), controller.approve);
router.post("/:id/reject", strictRateLimit, requirePermission(Permission.TransfersApprove), validateParams(idParamsSchema), validateBody(rejectSchema), idempotency(), auditMutation({ action: "transfers.reject", resourceType: "transfers" }), controller.reject);
router.get("/:id/negotiations", requirePermission(Permission.TransfersRead), validateParams(idParamsSchema), auditAccess({ action: "transfers.negotiations.list", resourceType: "transfers" }), negotiationController.listForTransfer);
router.post("/:id/negotiations", requirePermission(Permission.TransfersManage), validateParams(idParamsSchema), validateBody(negotiationEntrySchema), idempotency(), auditMutation({ action: "transfers.negotiations.create", resourceType: "transfers" }), negotiationController.addForTransfer);

export default router;
