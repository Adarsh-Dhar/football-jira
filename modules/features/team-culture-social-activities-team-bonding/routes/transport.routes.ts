import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/transport.schemas.ts";
import { controller } from "../controllers/transport.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TransportRead), validateQuery(listQuerySchema), auditAccess({ action: "transport.list", resourceType: "transport" }), controller.list);
router.post("/", requirePermission(Permission.TransportManage), idempotency(), validateBody(createSchema), auditMutation({ action: "transport.create", resourceType: "transport" }), controller.create);
router.get("/:id", requirePermission(Permission.TransportRead), validateParams(idParamsSchema), auditAccess({ action: "transport.get", resourceType: "transport" }), controller.get);
router.patch("/:id", requirePermission(Permission.TransportManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "transport.update", resourceType: "transport" }), controller.update);

export default router;
