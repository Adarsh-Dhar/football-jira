import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/celebrations.schemas.ts";
import { controller } from "../controllers/celebrations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CelebrationsRead), validateQuery(listQuerySchema), auditAccess({ action: "celebrations.list", resourceType: "celebrations" }), controller.list);
router.post("/", requirePermission(Permission.CelebrationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "celebrations.create", resourceType: "celebrations" }), controller.create);
router.get("/:id", requirePermission(Permission.CelebrationsRead), validateParams(idParamsSchema), auditAccess({ action: "celebrations.get", resourceType: "celebrations" }), controller.get);
router.patch("/:id", requirePermission(Permission.CelebrationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "celebrations.update", resourceType: "celebrations" }), controller.update);

export default router;
