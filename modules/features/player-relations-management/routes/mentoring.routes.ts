import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/mentoring.schemas.ts";
import { controller } from "../controllers/mentoring.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MentoringRead), validateQuery(listQuerySchema), auditAccess({ action: "mentoring.list", resourceType: "mentoring" }), controller.list);
router.post("/", requirePermission(Permission.MentoringManage), idempotency(), validateBody(createSchema), auditMutation({ action: "mentoring.create", resourceType: "mentoring" }), controller.create);
router.get("/:id", requirePermission(Permission.MentoringRead), validateParams(idParamsSchema), auditAccess({ action: "mentoring.get", resourceType: "mentoring" }), controller.get);
router.patch("/:id", requirePermission(Permission.MentoringManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "mentoring.update", resourceType: "mentoring" }), controller.update);

export default router;
