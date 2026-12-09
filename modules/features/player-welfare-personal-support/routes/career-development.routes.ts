import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/career-development.schemas.ts";
import { controller } from "../controllers/career-development.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CareerDevelopmentRead), validateQuery(listQuerySchema), auditAccess({ action: "career-development.list", resourceType: "career-development" }), controller.list);
router.post("/", requirePermission(Permission.CareerDevelopmentManage), idempotency(), validateBody(createSchema), auditMutation({ action: "career-development.create", resourceType: "career-development" }), controller.create);
router.get("/:id", requirePermission(Permission.CareerDevelopmentRead), validateParams(idParamsSchema), auditAccess({ action: "career-development.get", resourceType: "career-development" }), controller.get);
router.patch("/:id", requirePermission(Permission.CareerDevelopmentManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "career-development.update", resourceType: "career-development" }), controller.update);

export default router;
