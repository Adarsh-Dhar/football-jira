import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/safeguarding-cases.schemas.ts";
import { controller } from "../controllers/safeguarding-cases.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SafeguardingCasesRead), validateQuery(listQuerySchema), auditAccess({ action: "safeguarding-cases.list", resourceType: "safeguarding-cases" }), controller.list);
router.post("/", requirePermission(Permission.SafeguardingCasesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "safeguarding-cases.create", resourceType: "safeguarding-cases" }), controller.create);
router.get("/:id", requirePermission(Permission.SafeguardingCasesRead), validateParams(idParamsSchema), auditAccess({ action: "safeguarding-cases.get", resourceType: "safeguarding-cases" }), controller.get);
router.patch("/:id", requirePermission(Permission.SafeguardingCasesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "safeguarding-cases.update", resourceType: "safeguarding-cases" }), controller.update);

export default router;
