import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/press-conferences.schemas.ts";
import { controller } from "../controllers/press-conferences.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.PressConferencesRead), validateQuery(listQuerySchema), auditAccess({ action: "press-conferences.list", resourceType: "press-conferences" }), controller.list);
router.post("/", requirePermission(Permission.PressConferencesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "press-conferences.create", resourceType: "press-conferences" }), controller.create);
router.get("/:id", requirePermission(Permission.PressConferencesRead), validateParams(idParamsSchema), auditAccess({ action: "press-conferences.get", resourceType: "press-conferences" }), controller.get);
router.patch("/:id", requirePermission(Permission.PressConferencesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "press-conferences.update", resourceType: "press-conferences" }), controller.update);

export default router;
