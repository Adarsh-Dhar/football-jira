import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/agent-communications.schemas.ts";
import { controller } from "../controllers/agent-communications.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AgentCommunicationsRead), validateQuery(listQuerySchema), auditAccess({ action: "agent-communications.list", resourceType: "agent-communications" }), controller.list);
router.post("/", requirePermission(Permission.AgentCommunicationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "agent-communications.create", resourceType: "agent-communications" }), controller.create);
router.get("/:id", requirePermission(Permission.AgentCommunicationsRead), validateParams(idParamsSchema), auditAccess({ action: "agent-communications.get", resourceType: "agent-communications" }), controller.get);
router.patch("/:id", requirePermission(Permission.AgentCommunicationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "agent-communications.update", resourceType: "agent-communications" }), controller.update);

export default router;
