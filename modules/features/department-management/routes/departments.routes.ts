import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/departments.schemas.ts";
import { controller } from "../controllers/departments.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DepartmentsRead), validateQuery(listQuerySchema), auditAccess({ action: "departments.list", resourceType: "departments" }), controller.list);
router.post("/", requirePermission(Permission.DepartmentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "departments.create", resourceType: "departments" }), controller.create);
router.get("/:id", requirePermission(Permission.DepartmentsRead), validateParams(idParamsSchema), auditAccess({ action: "departments.get", resourceType: "departments" }), controller.get);
router.patch("/:id", requirePermission(Permission.DepartmentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "departments.update", resourceType: "departments" }), controller.update);

export default router;
