import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/profiles.schemas.ts";
import { controller } from "../controllers/profiles.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ProfilesRead), validateQuery(listQuerySchema), auditAccess({ action: "profiles.list", resourceType: "profiles" }), controller.list);
router.post("/", requirePermission(Permission.ProfilesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "profiles.create", resourceType: "profiles" }), controller.create);
router.get("/:id", requirePermission(Permission.ProfilesRead), validateParams(idParamsSchema), auditAccess({ action: "profiles.get", resourceType: "profiles" }), controller.get);
router.patch("/:id", requirePermission(Permission.ProfilesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "profiles.update", resourceType: "profiles" }), controller.update);

export default router;
