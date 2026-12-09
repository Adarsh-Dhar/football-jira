import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/milestones.schemas.ts";
import { controller } from "../controllers/milestones.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MilestonesRead), validateQuery(listQuerySchema), auditAccess({ action: "milestones.list", resourceType: "milestones" }), controller.list);
router.post("/", requirePermission(Permission.MilestonesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "milestones.create", resourceType: "milestones" }), controller.create);
router.get("/:id", requirePermission(Permission.MilestonesRead), validateParams(idParamsSchema), auditAccess({ action: "milestones.get", resourceType: "milestones" }), controller.get);
router.patch("/:id", requirePermission(Permission.MilestonesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "milestones.update", resourceType: "milestones" }), controller.update);

export default router;
