import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/supplies.schemas.ts";
import { controller } from "../controllers/supplies.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SuppliesRead), validateQuery(listQuerySchema), auditAccess({ action: "supplies.list", resourceType: "supplies" }), controller.list);
router.post("/", requirePermission(Permission.SuppliesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "supplies.create", resourceType: "supplies" }), controller.create);
router.get("/:id", requirePermission(Permission.SuppliesRead), validateParams(idParamsSchema), auditAccess({ action: "supplies.get", resourceType: "supplies" }), controller.get);
router.patch("/:id", requirePermission(Permission.SuppliesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "supplies.update", resourceType: "supplies" }), controller.update);

export default router;
