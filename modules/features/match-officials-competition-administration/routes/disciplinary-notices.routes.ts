import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/disciplinary-notices.schemas.ts";
import { controller } from "../controllers/disciplinary-notices.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DisciplinaryNoticesRead), validateQuery(listQuerySchema), auditAccess({ action: "disciplinary-notices.list", resourceType: "disciplinary-notices" }), controller.list);
router.post("/", requirePermission(Permission.DisciplinaryNoticesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "disciplinary-notices.create", resourceType: "disciplinary-notices" }), controller.create);
router.get("/:id", requirePermission(Permission.DisciplinaryNoticesRead), validateParams(idParamsSchema), auditAccess({ action: "disciplinary-notices.get", resourceType: "disciplinary-notices" }), controller.get);
router.patch("/:id", requirePermission(Permission.DisciplinaryNoticesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "disciplinary-notices.update", resourceType: "disciplinary-notices" }), controller.update);

export default router;
