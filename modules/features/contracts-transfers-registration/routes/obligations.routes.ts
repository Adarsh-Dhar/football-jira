import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/obligations.schemas.ts";
import { controller } from "../controllers/obligations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ObligationsRead), validateQuery(listQuerySchema), auditAccess({ action: "obligations.list", resourceType: "obligations" }), controller.list);
router.post("/", requirePermission(Permission.ObligationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "obligations.create", resourceType: "obligations" }), controller.create);
router.get("/:id", requirePermission(Permission.ObligationsRead), validateParams(idParamsSchema), auditAccess({ action: "obligations.get", resourceType: "obligations" }), controller.get);
router.patch("/:id", requirePermission(Permission.ObligationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "obligations.update", resourceType: "obligations" }), controller.update);

export default router;
