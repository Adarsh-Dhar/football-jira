import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/seasons.schemas.ts";
import { controller } from "../controllers/seasons.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SeasonsRead), validateQuery(listQuerySchema), auditAccess({ action: "seasons.list", resourceType: "seasons" }), controller.list);
router.post("/", requirePermission(Permission.SeasonsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "seasons.create", resourceType: "seasons" }), controller.create);
router.get("/:id", requirePermission(Permission.SeasonsRead), validateParams(idParamsSchema), auditAccess({ action: "seasons.get", resourceType: "seasons" }), controller.get);
router.patch("/:id", requirePermission(Permission.SeasonsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "seasons.update", resourceType: "seasons" }), controller.update);

export default router;
