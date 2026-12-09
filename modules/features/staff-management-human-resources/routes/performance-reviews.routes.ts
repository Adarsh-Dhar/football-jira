import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/performance-reviews.schemas.ts";
import { controller } from "../controllers/performance-reviews.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.PerformanceReviewsRead), validateQuery(listQuerySchema), auditAccess({ action: "performance-reviews.list", resourceType: "performance-reviews" }), controller.list);
router.post("/", requirePermission(Permission.PerformanceReviewsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "performance-reviews.create", resourceType: "performance-reviews" }), controller.create);
router.get("/:id", requirePermission(Permission.PerformanceReviewsRead), validateParams(idParamsSchema), auditAccess({ action: "performance-reviews.get", resourceType: "performance-reviews" }), controller.get);
router.patch("/:id", requirePermission(Permission.PerformanceReviewsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "performance-reviews.update", resourceType: "performance-reviews" }), controller.update);

export default router;
