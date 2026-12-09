import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/access-passes.schemas.ts";
import { controller } from "../controllers/access-passes.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AccessPassesRead), validateQuery(listQuerySchema), auditAccess({ action: "access-passes.list", resourceType: "access-passes" }), controller.list);
router.post("/", requirePermission(Permission.AccessPassesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "access-passes.create", resourceType: "access-passes" }), controller.create);
router.get("/:id", requirePermission(Permission.AccessPassesRead), validateParams(idParamsSchema), auditAccess({ action: "access-passes.get", resourceType: "access-passes" }), controller.get);
router.patch("/:id", requirePermission(Permission.AccessPassesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "access-passes.update", resourceType: "access-passes" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.AccessPassesApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "access-passes.approve", resourceType: "access-passes" }), controller.approve);

export default router;
