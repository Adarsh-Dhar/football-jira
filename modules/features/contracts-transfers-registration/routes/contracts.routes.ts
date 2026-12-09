import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/contracts.schemas.ts";
import { controller } from "../controllers/contracts.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ContractsRead), validateQuery(listQuerySchema), auditAccess({ action: "contracts.list", resourceType: "contracts" }), controller.list);
router.post("/", requirePermission(Permission.ContractsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "contracts.create", resourceType: "contracts" }), controller.create);
router.get("/:id", requirePermission(Permission.ContractsRead), validateParams(idParamsSchema), auditAccess({ action: "contracts.get", resourceType: "contracts" }), controller.get);
router.patch("/:id", requirePermission(Permission.ContractsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "contracts.update", resourceType: "contracts" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.ContractsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "contracts.approve", resourceType: "contracts" }), controller.approve);

export default router;
