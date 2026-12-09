import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/memberships.schemas.ts";
import { controller } from "../controllers/memberships.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MembershipsRead), validateQuery(listQuerySchema), auditAccess({ action: "memberships.list", resourceType: "memberships" }), controller.list);
router.post("/", requirePermission(Permission.MembershipsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "memberships.create", resourceType: "memberships" }), controller.create);
router.get("/:id", requirePermission(Permission.MembershipsRead), validateParams(idParamsSchema), auditAccess({ action: "memberships.get", resourceType: "memberships" }), controller.get);
router.patch("/:id", requirePermission(Permission.MembershipsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "memberships.update", resourceType: "memberships" }), controller.update);

export default router;
