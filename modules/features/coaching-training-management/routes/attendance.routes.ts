import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import {
  bulkCreateSchema,
  createSchema,
  idParamsSchema,
  listQuerySchema,
  updateSchema,
} from "../schemas/attendance.schemas.ts";
import { controller } from "../controllers/attendance.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AttendanceRead), validateQuery(listQuerySchema), auditAccess({ action: "attendance.list", resourceType: "attendance" }), controller.list);
router.post("/", requirePermission(Permission.AttendanceManage), idempotency(), validateBody(createSchema), auditMutation({ action: "attendance.create", resourceType: "attendance" }), controller.create);
router.post("/bulk", requirePermission(Permission.AttendanceManage), idempotency(), validateBody(bulkCreateSchema), auditMutation({ action: "attendance.bulk_create", resourceType: "attendance" }), controller.createBulk);
router.get("/:id", requirePermission(Permission.AttendanceRead), validateParams(idParamsSchema), auditAccess({ action: "attendance.get", resourceType: "attendance" }), controller.get);
router.patch("/:id", requirePermission(Permission.AttendanceManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "attendance.update", resourceType: "attendance" }), controller.update);

export default router;
