import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/categories.schemas.ts";
import { controller } from "../controllers/categories.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CategoriesRead), validateQuery(listQuerySchema), auditAccess({ action: "categories.list", resourceType: "categories" }), controller.list);
router.post("/", requirePermission(Permission.CategoriesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "categories.create", resourceType: "categories" }), controller.create);
router.get("/:id", requirePermission(Permission.CategoriesRead), validateParams(idParamsSchema), auditAccess({ action: "categories.get", resourceType: "categories" }), controller.get);
router.patch("/:id", requirePermission(Permission.CategoriesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "categories.update", resourceType: "categories" }), controller.update);

export default router;
