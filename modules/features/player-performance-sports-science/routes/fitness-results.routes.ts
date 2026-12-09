import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/fitness-results.schemas.ts";
import { controller } from "../controllers/fitness-results.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.FitnessResultsRead), validateQuery(listQuerySchema), auditAccess({ action: "fitness-results.list", resourceType: "fitness-results" }), controller.list);
router.post("/", requirePermission(Permission.FitnessResultsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "fitness-results.create", resourceType: "fitness-results" }), controller.create);
router.get("/:id", requirePermission(Permission.FitnessResultsRead), validateParams(idParamsSchema), auditAccess({ action: "fitness-results.get", resourceType: "fitness-results" }), controller.get);
router.patch("/:id", requirePermission(Permission.FitnessResultsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "fitness-results.update", resourceType: "fitness-results" }), controller.update);

export default router;
