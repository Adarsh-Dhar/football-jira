import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/appearances.schemas.ts";
import { controller } from "../controllers/appearances.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AppearancesRead), validateQuery(listQuerySchema), auditAccess({ action: "appearances.list", resourceType: "appearances" }), controller.list);
router.post("/", requirePermission(Permission.AppearancesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "appearances.create", resourceType: "appearances" }), controller.create);
router.get("/:id", requirePermission(Permission.AppearancesRead), validateParams(idParamsSchema), auditAccess({ action: "appearances.get", resourceType: "appearances" }), controller.get);
router.patch("/:id", requirePermission(Permission.AppearancesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "appearances.update", resourceType: "appearances" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.AppearancesApprove), validateParams(idParamsSchema), auditMutation({ action: "appearances.approve", resourceType: "appearances" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.AppearancesApprove), validateParams(idParamsSchema), auditMutation({ action: "appearances.reject", resourceType: "appearances" }), controller.reject);

export default router;
