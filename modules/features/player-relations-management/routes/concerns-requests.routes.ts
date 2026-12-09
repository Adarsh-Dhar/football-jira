import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/concerns-requests.schemas.ts";
import { controller } from "../controllers/concerns-requests.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ConcernsRequestsRead), validateQuery(listQuerySchema), auditAccess({ action: "concerns-requests.list", resourceType: "concerns-requests" }), controller.list);
router.post("/", requirePermission(Permission.ConcernsRequestsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "concerns-requests.create", resourceType: "concerns-requests" }), controller.create);
router.get("/:id", requirePermission(Permission.ConcernsRequestsRead), validateParams(idParamsSchema), auditAccess({ action: "concerns-requests.get", resourceType: "concerns-requests" }), controller.get);
router.patch("/:id", requirePermission(Permission.ConcernsRequestsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "concerns-requests.update", resourceType: "concerns-requests" }), controller.update);

export default router;
