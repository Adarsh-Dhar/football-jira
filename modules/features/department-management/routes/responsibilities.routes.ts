import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/responsibilities.schemas.ts";
import { controller } from "../controllers/responsibilities.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ResponsibilitiesRead), validateQuery(listQuerySchema), auditAccess({ action: "responsibilities.list", resourceType: "responsibilities" }), controller.list);
router.post("/", requirePermission(Permission.ResponsibilitiesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "responsibilities.create", resourceType: "responsibilities" }), controller.create);
router.get("/:id", requirePermission(Permission.ResponsibilitiesRead), validateParams(idParamsSchema), auditAccess({ action: "responsibilities.get", resourceType: "responsibilities" }), controller.get);
router.patch("/:id", requirePermission(Permission.ResponsibilitiesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "responsibilities.update", resourceType: "responsibilities" }), controller.update);

export default router;
