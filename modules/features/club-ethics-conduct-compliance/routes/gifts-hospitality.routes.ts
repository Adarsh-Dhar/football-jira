import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/gifts-hospitality.schemas.ts";
import { controller } from "../controllers/gifts-hospitality.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.GiftsHospitalityRead), validateQuery(listQuerySchema), auditAccess({ action: "gifts-hospitality.list", resourceType: "gifts-hospitality" }), controller.list);
router.post("/", requirePermission(Permission.GiftsHospitalityManage), idempotency(), validateBody(createSchema), auditMutation({ action: "gifts-hospitality.create", resourceType: "gifts-hospitality" }), controller.create);
router.get("/:id", requirePermission(Permission.GiftsHospitalityRead), validateParams(idParamsSchema), auditAccess({ action: "gifts-hospitality.get", resourceType: "gifts-hospitality" }), controller.get);
router.patch("/:id", requirePermission(Permission.GiftsHospitalityManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "gifts-hospitality.update", resourceType: "gifts-hospitality" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.GiftsHospitalityApprove), validateParams(idParamsSchema), auditMutation({ action: "gifts-hospitality.approve", resourceType: "gifts-hospitality" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.GiftsHospitalityApprove), validateParams(idParamsSchema), auditMutation({ action: "gifts-hospitality.reject", resourceType: "gifts-hospitality" }), controller.reject);

export default router;
