import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/widgets.schemas.ts";
import { controller } from "../controllers/widgets.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.WidgetsRead), validateQuery(listQuerySchema), auditAccess({ action: "widgets.list", resourceType: "widgets" }), controller.list);
router.post("/", requirePermission(Permission.WidgetsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "widgets.create", resourceType: "widgets" }), controller.create);
router.get("/:id", requirePermission(Permission.WidgetsRead), validateParams(idParamsSchema), auditAccess({ action: "widgets.get", resourceType: "widgets" }), controller.get);
router.patch("/:id", requirePermission(Permission.WidgetsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "widgets.update", resourceType: "widgets" }), controller.update);

export default router;
