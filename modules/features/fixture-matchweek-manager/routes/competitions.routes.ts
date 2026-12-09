import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/competitions.schemas.ts";
import { controller } from "../controllers/competitions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CompetitionsRead), validateQuery(listQuerySchema), auditAccess({ action: "competitions.list", resourceType: "competitions" }), controller.list);
router.post("/", requirePermission(Permission.CompetitionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "competitions.create", resourceType: "competitions" }), controller.create);
router.get("/:id", requirePermission(Permission.CompetitionsRead), validateParams(idParamsSchema), auditAccess({ action: "competitions.get", resourceType: "competitions" }), controller.get);
router.patch("/:id", requirePermission(Permission.CompetitionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "competitions.update", resourceType: "competitions" }), controller.update);

export default router;
