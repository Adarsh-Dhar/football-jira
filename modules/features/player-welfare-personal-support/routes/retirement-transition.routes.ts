import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/retirement-transition.schemas.ts";
import { controller } from "../controllers/retirement-transition.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RetirementTransitionRead), validateQuery(listQuerySchema), auditAccess({ action: "retirement-transition.list", resourceType: "retirement-transition" }), controller.list);
router.post("/", requirePermission(Permission.RetirementTransitionManage), idempotency(), validateBody(createSchema), auditMutation({ action: "retirement-transition.create", resourceType: "retirement-transition" }), controller.create);
router.get("/:id", requirePermission(Permission.RetirementTransitionRead), validateParams(idParamsSchema), auditAccess({ action: "retirement-transition.get", resourceType: "retirement-transition" }), controller.get);
router.patch("/:id", requirePermission(Permission.RetirementTransitionManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "retirement-transition.update", resourceType: "retirement-transition" }), controller.update);

export default router;
