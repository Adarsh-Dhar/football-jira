import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/reputation-incidents.schemas.ts";
import { controller } from "../controllers/reputation-incidents.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ReputationIncidentsRead), validateQuery(listQuerySchema), auditAccess({ action: "reputation-incidents.list", resourceType: "reputation-incidents" }), controller.list);
router.post("/", requirePermission(Permission.ReputationIncidentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "reputation-incidents.create", resourceType: "reputation-incidents" }), controller.create);
router.get("/:id", requirePermission(Permission.ReputationIncidentsRead), validateParams(idParamsSchema), auditAccess({ action: "reputation-incidents.get", resourceType: "reputation-incidents" }), controller.get);
router.patch("/:id", requirePermission(Permission.ReputationIncidentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "reputation-incidents.update", resourceType: "reputation-incidents" }), controller.update);

export default router;
