import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/trips.schemas.ts";
import { controller } from "../controllers/trips.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TripsRead), validateQuery(listQuerySchema), auditAccess({ action: "trips.list", resourceType: "trips" }), controller.list);
router.post("/", requirePermission(Permission.TripsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "trips.create", resourceType: "trips" }), controller.create);
router.get("/:id", requirePermission(Permission.TripsRead), validateParams(idParamsSchema), auditAccess({ action: "trips.get", resourceType: "trips" }), controller.get);
router.patch("/:id", requirePermission(Permission.TripsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "trips.update", resourceType: "trips" }), controller.update);

export default router;
