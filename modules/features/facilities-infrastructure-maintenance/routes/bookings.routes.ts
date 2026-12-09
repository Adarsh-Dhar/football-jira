import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/bookings.schemas.ts";
import { controller } from "../controllers/bookings.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.BookingsRead), validateQuery(listQuerySchema), auditAccess({ action: "bookings.list", resourceType: "bookings" }), controller.list);
router.post("/", requirePermission(Permission.BookingsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "bookings.create", resourceType: "bookings" }), controller.create);
router.get("/:id", requirePermission(Permission.BookingsRead), validateParams(idParamsSchema), auditAccess({ action: "bookings.get", resourceType: "bookings" }), controller.get);
router.patch("/:id", requirePermission(Permission.BookingsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "bookings.update", resourceType: "bookings" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.BookingsApprove), validateParams(idParamsSchema), auditMutation({ action: "bookings.approve", resourceType: "bookings" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.BookingsApprove), validateParams(idParamsSchema), auditMutation({ action: "bookings.reject", resourceType: "bookings" }), controller.reject);

export default router;
