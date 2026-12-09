import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/housing-support.schemas.ts";
import { controller } from "../controllers/housing-support.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.HousingSupportRead), validateQuery(listQuerySchema), auditAccess({ action: "housing-support.list", resourceType: "housing-support" }), controller.list);
router.post("/", requirePermission(Permission.HousingSupportManage), idempotency(), validateBody(createSchema), auditMutation({ action: "housing-support.create", resourceType: "housing-support" }), controller.create);
router.get("/:id", requirePermission(Permission.HousingSupportRead), validateParams(idParamsSchema), auditAccess({ action: "housing-support.get", resourceType: "housing-support" }), controller.get);
router.patch("/:id", requirePermission(Permission.HousingSupportManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "housing-support.update", resourceType: "housing-support" }), controller.update);

export default router;
