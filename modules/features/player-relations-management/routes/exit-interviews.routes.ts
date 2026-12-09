import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/exit-interviews.schemas.ts";
import { controller } from "../controllers/exit-interviews.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ExitInterviewsRead), validateQuery(listQuerySchema), auditAccess({ action: "exit-interviews.list", resourceType: "exit-interviews" }), controller.list);
router.post("/", requirePermission(Permission.ExitInterviewsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "exit-interviews.create", resourceType: "exit-interviews" }), controller.create);
router.get("/:id", requirePermission(Permission.ExitInterviewsRead), validateParams(idParamsSchema), auditAccess({ action: "exit-interviews.get", resourceType: "exit-interviews" }), controller.get);
router.patch("/:id", requirePermission(Permission.ExitInterviewsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "exit-interviews.update", resourceType: "exit-interviews" }), controller.update);

export default router;
