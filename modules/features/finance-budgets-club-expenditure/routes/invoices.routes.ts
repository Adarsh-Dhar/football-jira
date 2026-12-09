import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/invoices.schemas.ts";
import { controller } from "../controllers/invoices.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.InvoicesRead), validateQuery(listQuerySchema), auditAccess({ action: "invoices.list", resourceType: "invoices" }), controller.list);
router.post("/", requirePermission(Permission.InvoicesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "invoices.create", resourceType: "invoices" }), controller.create);
router.get("/:id", requirePermission(Permission.InvoicesRead), validateParams(idParamsSchema), auditAccess({ action: "invoices.get", resourceType: "invoices" }), controller.get);
router.patch("/:id", requirePermission(Permission.InvoicesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "invoices.update", resourceType: "invoices" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.InvoicesApprove), validateParams(idParamsSchema), auditMutation({ action: "invoices.approve", resourceType: "invoices" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.InvoicesApprove), validateParams(idParamsSchema), auditMutation({ action: "invoices.reject", resourceType: "invoices" }), controller.reject);

export default router;
