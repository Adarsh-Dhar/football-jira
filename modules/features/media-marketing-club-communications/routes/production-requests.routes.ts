import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/production-requests.schemas.ts";
import { controller } from "../controllers/production-requests.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ProductionRequestsRead), validateQuery(listQuerySchema), auditAccess({ action: "production-requests.list", resourceType: "production-requests" }), controller.list);
router.post("/", requirePermission(Permission.ProductionRequestsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "production-requests.create", resourceType: "production-requests" }), controller.create);
router.get("/:id", requirePermission(Permission.ProductionRequestsRead), validateParams(idParamsSchema), auditAccess({ action: "production-requests.get", resourceType: "production-requests" }), controller.get);
router.patch("/:id", requirePermission(Permission.ProductionRequestsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "production-requests.update", resourceType: "production-requests" }), controller.update);

export default router;
