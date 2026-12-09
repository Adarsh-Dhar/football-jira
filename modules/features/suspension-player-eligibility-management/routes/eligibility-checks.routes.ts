import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/eligibility-checks.schemas.ts";
import { controller } from "../controllers/eligibility-checks.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.EligibilityChecksRead), validateQuery(listQuerySchema), auditAccess({ action: "eligibility-checks.list", resourceType: "eligibility-checks" }), controller.list);
router.post("/", requirePermission(Permission.EligibilityChecksManage), idempotency(), validateBody(createSchema), auditMutation({ action: "eligibility-checks.create", resourceType: "eligibility-checks" }), controller.create);
router.get("/:id", requirePermission(Permission.EligibilityChecksRead), validateParams(idParamsSchema), auditAccess({ action: "eligibility-checks.get", resourceType: "eligibility-checks" }), controller.get);
router.patch("/:id", requirePermission(Permission.EligibilityChecksManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "eligibility-checks.update", resourceType: "eligibility-checks" }), controller.update);

export default router;
