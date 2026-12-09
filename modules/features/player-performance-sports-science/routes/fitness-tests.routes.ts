import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/fitness-tests.schemas.ts";
import { controller } from "../controllers/fitness-tests.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.FitnessTestsRead), validateQuery(listQuerySchema), auditAccess({ action: "fitness-tests.list", resourceType: "fitness-tests" }), controller.list);
router.post("/", requirePermission(Permission.FitnessTestsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "fitness-tests.create", resourceType: "fitness-tests" }), controller.create);
router.get("/:id", requirePermission(Permission.FitnessTestsRead), validateParams(idParamsSchema), auditAccess({ action: "fitness-tests.get", resourceType: "fitness-tests" }), controller.get);
router.patch("/:id", requirePermission(Permission.FitnessTestsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "fitness-tests.update", resourceType: "fitness-tests" }), controller.update);

export default router;
