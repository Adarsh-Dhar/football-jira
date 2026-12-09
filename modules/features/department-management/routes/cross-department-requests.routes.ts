import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/cross-department-requests.schemas.ts";
import { controller } from "../controllers/cross-department-requests.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CrossDepartmentRequestsRead), validateQuery(listQuerySchema), auditAccess({ action: "cross-department-requests.list", resourceType: "cross-department-requests" }), controller.list);
router.post("/", requirePermission(Permission.CrossDepartmentRequestsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "cross-department-requests.create", resourceType: "cross-department-requests" }), controller.create);
router.get("/:id", requirePermission(Permission.CrossDepartmentRequestsRead), validateParams(idParamsSchema), auditAccess({ action: "cross-department-requests.get", resourceType: "cross-department-requests" }), controller.get);
router.patch("/:id", requirePermission(Permission.CrossDepartmentRequestsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "cross-department-requests.update", resourceType: "cross-department-requests" }), controller.update);

export default router;
