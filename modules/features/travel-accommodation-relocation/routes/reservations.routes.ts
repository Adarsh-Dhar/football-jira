import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/reservations.schemas.ts";
import { controller } from "../controllers/reservations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ReservationsRead), validateQuery(listQuerySchema), auditAccess({ action: "reservations.list", resourceType: "reservations" }), controller.list);
router.post("/", requirePermission(Permission.ReservationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "reservations.create", resourceType: "reservations" }), controller.create);
router.get("/:id", requirePermission(Permission.ReservationsRead), validateParams(idParamsSchema), auditAccess({ action: "reservations.get", resourceType: "reservations" }), controller.get);
router.patch("/:id", requirePermission(Permission.ReservationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "reservations.update", resourceType: "reservations" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.ReservationsApprove), validateParams(idParamsSchema), auditMutation({ action: "reservations.approve", resourceType: "reservations" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.ReservationsApprove), validateParams(idParamsSchema), auditMutation({ action: "reservations.reject", resourceType: "reservations" }), controller.reject);

export default router;
