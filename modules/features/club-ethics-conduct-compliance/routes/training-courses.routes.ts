import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/training-courses.schemas.ts";
import { controller } from "../controllers/training-courses.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TrainingCoursesRead), validateQuery(listQuerySchema), auditAccess({ action: "training-courses.list", resourceType: "training-courses" }), controller.list);
router.post("/", requirePermission(Permission.TrainingCoursesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "training-courses.create", resourceType: "training-courses" }), controller.create);
router.get("/:id", requirePermission(Permission.TrainingCoursesRead), validateParams(idParamsSchema), auditAccess({ action: "training-courses.get", resourceType: "training-courses" }), controller.get);
router.patch("/:id", requirePermission(Permission.TrainingCoursesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "training-courses.update", resourceType: "training-courses" }), controller.update);

export default router;
