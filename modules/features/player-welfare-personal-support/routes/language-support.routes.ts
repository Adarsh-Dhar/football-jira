import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/language-support.schemas.ts";
import { controller } from "../controllers/language-support.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.LanguageSupportRead), validateQuery(listQuerySchema), auditAccess({ action: "language-support.list", resourceType: "language-support" }), controller.list);
router.post("/", requirePermission(Permission.LanguageSupportManage), idempotency(), validateBody(createSchema), auditMutation({ action: "language-support.create", resourceType: "language-support" }), controller.create);
router.get("/:id", requirePermission(Permission.LanguageSupportRead), validateParams(idParamsSchema), auditAccess({ action: "language-support.get", resourceType: "language-support" }), controller.get);
router.patch("/:id", requirePermission(Permission.LanguageSupportManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "language-support.update", resourceType: "language-support" }), controller.update);

export default router;
