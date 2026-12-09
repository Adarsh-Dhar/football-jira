import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/members.schemas.ts";
import { controller } from "../controllers/members.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MembersRead), validateQuery(listQuerySchema), auditAccess({ action: "members.list", resourceType: "members" }), controller.list);
router.post("/", requirePermission(Permission.MembersManage), idempotency(), validateBody(createSchema), auditMutation({ action: "members.create", resourceType: "members" }), controller.create);
router.get("/:id", requirePermission(Permission.MembersRead), validateParams(idParamsSchema), auditAccess({ action: "members.get", resourceType: "members" }), controller.get);
router.patch("/:id", requirePermission(Permission.MembersManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "members.update", resourceType: "members" }), controller.update);

export default router;
