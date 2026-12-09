import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/risks.schemas.ts";
import { controller } from "../controllers/risks.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RisksRead), validateQuery(listQuerySchema), auditAccess({ action: "risks.list", resourceType: "risks" }), controller.list);
router.post("/", requirePermission(Permission.RisksManage), idempotency(), validateBody(createSchema), auditMutation({ action: "risks.create", resourceType: "risks" }), controller.create);
router.get("/:id", requirePermission(Permission.RisksRead), validateParams(idParamsSchema), auditAccess({ action: "risks.get", resourceType: "risks" }), controller.get);
router.patch("/:id", requirePermission(Permission.RisksManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "risks.update", resourceType: "risks" }), controller.update);

export default router;
