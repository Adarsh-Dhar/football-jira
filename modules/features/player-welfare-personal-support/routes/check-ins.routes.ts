import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/check-ins.schemas.ts";
import { controller } from "../controllers/check-ins.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CheckInsRead), validateQuery(listQuerySchema), auditAccess({ action: "check-ins.list", resourceType: "check-ins" }), controller.list);
router.post("/", requirePermission(Permission.CheckInsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "check-ins.create", resourceType: "check-ins" }), controller.create);
router.get("/:id", requirePermission(Permission.CheckInsRead), validateParams(idParamsSchema), auditAccess({ action: "check-ins.get", resourceType: "check-ins" }), controller.get);
router.patch("/:id", requirePermission(Permission.CheckInsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "check-ins.update", resourceType: "check-ins" }), controller.update);

export default router;
