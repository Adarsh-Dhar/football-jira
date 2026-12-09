import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/incidents.schemas.ts";
import { controller } from "../controllers/incidents.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.IncidentsRead), validateQuery(listQuerySchema), auditAccess({ action: "incidents.list", resourceType: "incidents" }), controller.list);
router.post("/", requirePermission(Permission.IncidentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "incidents.create", resourceType: "incidents" }), controller.create);
router.get("/:id", requirePermission(Permission.IncidentsRead), validateParams(idParamsSchema), auditAccess({ action: "incidents.get", resourceType: "incidents" }), controller.get);
router.patch("/:id", requirePermission(Permission.IncidentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "incidents.update", resourceType: "incidents" }), controller.update);
router.post("/:id/resolve", strictRateLimit, requirePermission(Permission.IncidentsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "incidents.resolve", resourceType: "incidents" }), controller.resolve);

export default router;
