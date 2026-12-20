import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requireAnyPermission, requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import {
  createObservationSchema, idParamsSchema, listObservationsQuerySchema,
  updateObservationSchema,
} from "../schemas/scout-observations.schemas.ts";
import { controller } from "../controllers/scout-observations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ScoutObservationsRead), validateQuery(listObservationsQuerySchema), auditAccess({ action: "scout-observations.list", resourceType: "scout-observations" }), controller.list);
// Scouts record their own observations; the service pins the author
// to the authenticated caller and scopes edits to the author unless
// the caller holds the manage permission.
router.post("/", strictRateLimit, requireAnyPermission(Permission.ScoutObservationsRead, Permission.ScoutObservationsManage), idempotency(), validateBody(createObservationSchema), auditMutation({ action: "scout-observations.create", resourceType: "scout-observations" }), controller.create);
router.get("/:id", requirePermission(Permission.ScoutObservationsRead), validateParams(idParamsSchema), auditAccess({ action: "scout-observations.get", resourceType: "scout-observations" }), controller.get);
router.patch("/:id", requireAnyPermission(Permission.ScoutObservationsRead, Permission.ScoutObservationsManage), validateParams(idParamsSchema), validateBody(updateObservationSchema), auditMutation({ action: "scout-observations.update", resourceType: "scout-observations" }), controller.update);
router.delete("/:id", requireAnyPermission(Permission.ScoutObservationsRead, Permission.ScoutObservationsManage), validateParams(idParamsSchema), auditMutation({ action: "scout-observations.delete", resourceType: "scout-observations" }), controller.remove);

export default router;
