import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/contractors.schemas.ts";
import { controller } from "../controllers/contractors.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ContractorsRead), validateQuery(listQuerySchema), auditAccess({ action: "contractors.list", resourceType: "contractors" }), controller.list);
router.post("/", requirePermission(Permission.ContractorsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "contractors.create", resourceType: "contractors" }), controller.create);
router.get("/:id", requirePermission(Permission.ContractorsRead), validateParams(idParamsSchema), auditAccess({ action: "contractors.get", resourceType: "contractors" }), controller.get);
router.patch("/:id", requirePermission(Permission.ContractorsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "contractors.update", resourceType: "contractors" }), controller.update);

export default router;
