import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/agents.schemas.ts";
import { controller } from "../controllers/agents.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AgentsRead), validateQuery(listQuerySchema), auditAccess({ action: "agents.list", resourceType: "agents" }), controller.list);
router.post("/", requirePermission(Permission.AgentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "agents.create", resourceType: "agents" }), controller.create);
router.get("/:id", requirePermission(Permission.AgentsRead), validateParams(idParamsSchema), auditAccess({ action: "agents.get", resourceType: "agents" }), controller.get);
router.patch("/:id", requirePermission(Permission.AgentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "agents.update", resourceType: "agents" }), controller.update);

export default router;
