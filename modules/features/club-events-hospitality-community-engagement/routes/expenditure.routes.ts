import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/expenditure.schemas.ts";
import { controller } from "../controllers/expenditure.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ExpenditureRead), validateQuery(listQuerySchema), auditAccess({ action: "expenditure.list", resourceType: "expenditure" }), controller.list);
router.post("/", requirePermission(Permission.ExpenditureManage), idempotency(), validateBody(createSchema), auditMutation({ action: "expenditure.create", resourceType: "expenditure" }), controller.create);
router.get("/:id", requirePermission(Permission.ExpenditureRead), validateParams(idParamsSchema), auditAccess({ action: "expenditure.get", resourceType: "expenditure" }), controller.get);
router.patch("/:id", requirePermission(Permission.ExpenditureManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "expenditure.update", resourceType: "expenditure" }), controller.update);

export default router;
