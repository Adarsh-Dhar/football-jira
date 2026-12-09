import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/repairs.schemas.ts";
import { controller } from "../controllers/repairs.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RepairsRead), validateQuery(listQuerySchema), auditAccess({ action: "repairs.list", resourceType: "repairs" }), controller.list);
router.post("/", requirePermission(Permission.RepairsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "repairs.create", resourceType: "repairs" }), controller.create);
router.get("/:id", requirePermission(Permission.RepairsRead), validateParams(idParamsSchema), auditAccess({ action: "repairs.get", resourceType: "repairs" }), controller.get);
router.patch("/:id", requirePermission(Permission.RepairsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "repairs.update", resourceType: "repairs" }), controller.update);

export default router;
