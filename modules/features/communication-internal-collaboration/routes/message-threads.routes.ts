import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/message-threads.schemas.ts";
import { controller } from "../controllers/message-threads.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MessageThreadsRead), validateQuery(listQuerySchema), auditAccess({ action: "message-threads.list", resourceType: "message-threads" }), controller.list);
router.post("/", requirePermission(Permission.MessageThreadsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "message-threads.create", resourceType: "message-threads" }), controller.create);
router.get("/:id", requirePermission(Permission.MessageThreadsRead), validateParams(idParamsSchema), auditAccess({ action: "message-threads.get", resourceType: "message-threads" }), controller.get);
router.patch("/:id", requirePermission(Permission.MessageThreadsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "message-threads.update", resourceType: "message-threads" }), controller.update);

export default router;
