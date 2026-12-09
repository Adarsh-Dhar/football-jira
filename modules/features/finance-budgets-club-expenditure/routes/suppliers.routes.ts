import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/suppliers.schemas.ts";
import { controller } from "../controllers/suppliers.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SuppliersRead), validateQuery(listQuerySchema), auditAccess({ action: "suppliers.list", resourceType: "suppliers" }), controller.list);
router.post("/", requirePermission(Permission.SuppliersManage), idempotency(), validateBody(createSchema), auditMutation({ action: "suppliers.create", resourceType: "suppliers" }), controller.create);
router.get("/:id", requirePermission(Permission.SuppliersRead), validateParams(idParamsSchema), auditAccess({ action: "suppliers.get", resourceType: "suppliers" }), controller.get);
router.patch("/:id", requirePermission(Permission.SuppliersManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "suppliers.update", resourceType: "suppliers" }), controller.update);

export default router;
