import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/statements.schemas.ts";
import { controller } from "../controllers/statements.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.StatementsRead), validateQuery(listQuerySchema), auditAccess({ action: "statements.list", resourceType: "statements" }), controller.list);
router.post("/", requirePermission(Permission.StatementsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "statements.create", resourceType: "statements" }), controller.create);
router.get("/:id", requirePermission(Permission.StatementsRead), validateParams(idParamsSchema), auditAccess({ action: "statements.get", resourceType: "statements" }), controller.get);
router.patch("/:id", requirePermission(Permission.StatementsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "statements.update", resourceType: "statements" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.StatementsApprove), validateParams(idParamsSchema), auditMutation({ action: "statements.approve", resourceType: "statements" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.StatementsApprove), validateParams(idParamsSchema), auditMutation({ action: "statements.reject", resourceType: "statements" }), controller.reject);

export default router;
