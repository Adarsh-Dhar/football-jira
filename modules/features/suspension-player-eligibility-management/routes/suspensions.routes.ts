import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/suspensions.schemas.ts";
import { controller } from "../controllers/suspensions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SuspensionsRead), validateQuery(listQuerySchema), auditAccess({ action: "suspensions.list", resourceType: "suspensions" }), controller.list);
router.post("/", requirePermission(Permission.SuspensionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "suspensions.create", resourceType: "suspensions" }), controller.create);
router.get("/:id", requirePermission(Permission.SuspensionsRead), validateParams(idParamsSchema), auditAccess({ action: "suspensions.get", resourceType: "suspensions" }), controller.get);
router.patch("/:id", requirePermission(Permission.SuspensionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "suspensions.update", resourceType: "suspensions" }), controller.update);

export default router;
