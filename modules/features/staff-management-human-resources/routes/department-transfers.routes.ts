import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/department-transfers.schemas.ts";
import { controller } from "../controllers/department-transfers.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DepartmentTransfersRead), validateQuery(listQuerySchema), auditAccess({ action: "department-transfers.list", resourceType: "department-transfers" }), controller.list);
router.post("/", requirePermission(Permission.DepartmentTransfersManage), idempotency(), validateBody(createSchema), auditMutation({ action: "department-transfers.create", resourceType: "department-transfers" }), controller.create);
router.get("/:id", requirePermission(Permission.DepartmentTransfersRead), validateParams(idParamsSchema), auditAccess({ action: "department-transfers.get", resourceType: "department-transfers" }), controller.get);
router.patch("/:id", requirePermission(Permission.DepartmentTransfersManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "department-transfers.update", resourceType: "department-transfers" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.DepartmentTransfersApprove), validateParams(idParamsSchema), auditMutation({ action: "department-transfers.approve", resourceType: "department-transfers" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.DepartmentTransfersApprove), validateParams(idParamsSchema), auditMutation({ action: "department-transfers.reject", resourceType: "department-transfers" }), controller.reject);

export default router;
