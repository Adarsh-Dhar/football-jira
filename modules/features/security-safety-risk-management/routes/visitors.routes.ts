import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/visitors.schemas.ts";
import { controller } from "../controllers/visitors.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.VisitorsRead), validateQuery(listQuerySchema), auditAccess({ action: "visitors.list", resourceType: "visitors" }), controller.list);
router.post("/", requirePermission(Permission.VisitorsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "visitors.create", resourceType: "visitors" }), controller.create);
router.get("/:id", requirePermission(Permission.VisitorsRead), validateParams(idParamsSchema), auditAccess({ action: "visitors.get", resourceType: "visitors" }), controller.get);
router.patch("/:id", requirePermission(Permission.VisitorsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "visitors.update", resourceType: "visitors" }), controller.update);

export default router;
