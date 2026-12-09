import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/crisis-cases.schemas.ts";
import { controller } from "../controllers/crisis-cases.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CrisisCasesRead), validateQuery(listQuerySchema), auditAccess({ action: "crisis-cases.list", resourceType: "crisis-cases" }), controller.list);
router.post("/", requirePermission(Permission.CrisisCasesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "crisis-cases.create", resourceType: "crisis-cases" }), controller.create);
router.get("/:id", requirePermission(Permission.CrisisCasesRead), validateParams(idParamsSchema), auditAccess({ action: "crisis-cases.get", resourceType: "crisis-cases" }), controller.get);
router.patch("/:id", requirePermission(Permission.CrisisCasesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "crisis-cases.update", resourceType: "crisis-cases" }), controller.update);
router.post("/:id/resolve", strictRateLimit, requirePermission(Permission.CrisisCasesApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "crisis-cases.resolve", resourceType: "crisis-cases" }), controller.resolve);

export default router;
