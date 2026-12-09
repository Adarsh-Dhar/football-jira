import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/repair-requests.schemas.ts";
import { controller } from "../controllers/repair-requests.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RepairRequestsRead), validateQuery(listQuerySchema), auditAccess({ action: "repair-requests.list", resourceType: "repair-requests" }), controller.list);
router.post("/", requirePermission(Permission.RepairRequestsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "repair-requests.create", resourceType: "repair-requests" }), controller.create);
router.get("/:id", requirePermission(Permission.RepairRequestsRead), validateParams(idParamsSchema), auditAccess({ action: "repair-requests.get", resourceType: "repair-requests" }), controller.get);
router.patch("/:id", requirePermission(Permission.RepairRequestsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "repair-requests.update", resourceType: "repair-requests" }), controller.update);

export default router;
