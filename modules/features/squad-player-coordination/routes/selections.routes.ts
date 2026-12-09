import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/selections.schemas.ts";
import { controller } from "../controllers/selections.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SelectionsRead), validateQuery(listQuerySchema), auditAccess({ action: "selections.list", resourceType: "selections" }), controller.list);
router.post("/", requirePermission(Permission.SelectionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "selections.create", resourceType: "selections" }), controller.create);
router.get("/:id", requirePermission(Permission.SelectionsRead), validateParams(idParamsSchema), auditAccess({ action: "selections.get", resourceType: "selections" }), controller.get);
router.patch("/:id", requirePermission(Permission.SelectionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "selections.update", resourceType: "selections" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.SelectionsApprove), validateParams(idParamsSchema), auditMutation({ action: "selections.approve", resourceType: "selections" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.SelectionsApprove), validateParams(idParamsSchema), auditMutation({ action: "selections.reject", resourceType: "selections" }), controller.reject);

export default router;
