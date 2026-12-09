import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/deadlines.schemas.ts";
import { controller } from "../controllers/deadlines.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DeadlinesRead), validateQuery(listQuerySchema), auditAccess({ action: "deadlines.list", resourceType: "deadlines" }), controller.list);
router.post("/", requirePermission(Permission.DeadlinesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "deadlines.create", resourceType: "deadlines" }), controller.create);
router.get("/:id", requirePermission(Permission.DeadlinesRead), validateParams(idParamsSchema), auditAccess({ action: "deadlines.get", resourceType: "deadlines" }), controller.get);
router.patch("/:id", requirePermission(Permission.DeadlinesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "deadlines.update", resourceType: "deadlines" }), controller.update);

export default router;
