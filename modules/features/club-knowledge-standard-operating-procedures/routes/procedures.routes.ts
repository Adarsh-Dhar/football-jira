import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/procedures.schemas.ts";
import { controller } from "../controllers/procedures.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ProceduresRead), validateQuery(listQuerySchema), auditAccess({ action: "procedures.list", resourceType: "procedures" }), controller.list);
router.post("/", requirePermission(Permission.ProceduresManage), idempotency(), validateBody(createSchema), auditMutation({ action: "procedures.create", resourceType: "procedures" }), controller.create);
router.get("/:id", requirePermission(Permission.ProceduresRead), validateParams(idParamsSchema), auditAccess({ action: "procedures.get", resourceType: "procedures" }), controller.get);
router.patch("/:id", requirePermission(Permission.ProceduresManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "procedures.update", resourceType: "procedures" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.ProceduresApprove), validateParams(idParamsSchema), auditMutation({ action: "procedures.approve", resourceType: "procedures" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.ProceduresApprove), validateParams(idParamsSchema), auditMutation({ action: "procedures.reject", resourceType: "procedures" }), controller.reject);

export default router;
