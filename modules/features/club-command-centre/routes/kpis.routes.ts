import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/kpis.schemas.ts";
import { controller } from "../controllers/kpis.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.KpisRead), validateQuery(listQuerySchema), auditAccess({ action: "kpis.list", resourceType: "kpis" }), controller.list);
router.post("/", requirePermission(Permission.KpisManage), idempotency(), validateBody(createSchema), auditMutation({ action: "kpis.create", resourceType: "kpis" }), controller.create);
router.get("/:id", requirePermission(Permission.KpisRead), validateParams(idParamsSchema), auditAccess({ action: "kpis.get", resourceType: "kpis" }), controller.get);
router.patch("/:id", requirePermission(Permission.KpisManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "kpis.update", resourceType: "kpis" }), controller.update);

export default router;
