import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/acknowledgements.schemas.ts";
import { controller } from "../controllers/acknowledgements.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AcknowledgementsRead), validateQuery(listQuerySchema), auditAccess({ action: "acknowledgements.list", resourceType: "acknowledgements" }), controller.list);
router.post("/", requirePermission(Permission.AcknowledgementsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "acknowledgements.create", resourceType: "acknowledgements" }), controller.create);
router.get("/:id", requirePermission(Permission.AcknowledgementsRead), validateParams(idParamsSchema), auditAccess({ action: "acknowledgements.get", resourceType: "acknowledgements" }), controller.get);
router.patch("/:id", requirePermission(Permission.AcknowledgementsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "acknowledgements.update", resourceType: "acknowledgements" }), controller.update);
router.post("/:id/acknowledge", strictRateLimit, requirePermission(Permission.AcknowledgementsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "acknowledgements.acknowledge", resourceType: "acknowledgements" }), controller.acknowledge);

export default router;
