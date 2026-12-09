import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/fixtures.schemas.ts";
import { controller } from "../controllers/fixtures.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.FixturesRead), validateQuery(listQuerySchema), auditAccess({ action: "fixtures.list", resourceType: "fixtures" }), controller.list);
router.post("/", requirePermission(Permission.FixturesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "fixtures.create", resourceType: "fixtures" }), controller.create);
router.get("/:id", requirePermission(Permission.FixturesRead), validateParams(idParamsSchema), auditAccess({ action: "fixtures.get", resourceType: "fixtures" }), controller.get);
router.patch("/:id", requirePermission(Permission.FixturesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "fixtures.update", resourceType: "fixtures" }), controller.update);

export default router;
