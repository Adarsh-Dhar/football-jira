import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/leadership-group.schemas.ts";
import { controller } from "../controllers/leadership-group.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.LeadershipGroupRead), validateQuery(listQuerySchema), auditAccess({ action: "leadership-group.list", resourceType: "leadership-group" }), controller.list);
router.post("/", requirePermission(Permission.LeadershipGroupManage), idempotency(), validateBody(createSchema), auditMutation({ action: "leadership-group.create", resourceType: "leadership-group" }), controller.create);
router.get("/:id", requirePermission(Permission.LeadershipGroupRead), validateParams(idParamsSchema), auditAccess({ action: "leadership-group.get", resourceType: "leadership-group" }), controller.get);
router.patch("/:id", requirePermission(Permission.LeadershipGroupManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "leadership-group.update", resourceType: "leadership-group" }), controller.update);

export default router;
