import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/drills.schemas.ts";
import { controller } from "../controllers/drills.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DrillsRead), validateQuery(listQuerySchema), auditAccess({ action: "drills.list", resourceType: "drills" }), controller.list);
router.post("/", requirePermission(Permission.DrillsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "drills.create", resourceType: "drills" }), controller.create);
router.get("/:id", requirePermission(Permission.DrillsRead), validateParams(idParamsSchema), auditAccess({ action: "drills.get", resourceType: "drills" }), controller.get);
router.patch("/:id", requirePermission(Permission.DrillsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "drills.update", resourceType: "drills" }), controller.update);

export default router;
