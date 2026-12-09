import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/appeal-deadlines.schemas.ts";
import { controller } from "../controllers/appeal-deadlines.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AppealDeadlinesRead), validateQuery(listQuerySchema), auditAccess({ action: "appeal-deadlines.list", resourceType: "appeal-deadlines" }), controller.list);
router.post("/", requirePermission(Permission.AppealDeadlinesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "appeal-deadlines.create", resourceType: "appeal-deadlines" }), controller.create);
router.get("/:id", requirePermission(Permission.AppealDeadlinesRead), validateParams(idParamsSchema), auditAccess({ action: "appeal-deadlines.get", resourceType: "appeal-deadlines" }), controller.get);
router.patch("/:id", requirePermission(Permission.AppealDeadlinesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "appeal-deadlines.update", resourceType: "appeal-deadlines" }), controller.update);

export default router;
