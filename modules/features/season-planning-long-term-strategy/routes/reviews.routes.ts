import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/reviews.schemas.ts";
import { controller } from "../controllers/reviews.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ReviewsRead), validateQuery(listQuerySchema), auditAccess({ action: "reviews.list", resourceType: "reviews" }), controller.list);
router.post("/", requirePermission(Permission.ReviewsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "reviews.create", resourceType: "reviews" }), controller.create);
router.get("/:id", requirePermission(Permission.ReviewsRead), validateParams(idParamsSchema), auditAccess({ action: "reviews.get", resourceType: "reviews" }), controller.get);
router.patch("/:id", requirePermission(Permission.ReviewsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "reviews.update", resourceType: "reviews" }), controller.update);
router.post("/:id/complete", strictRateLimit, requirePermission(Permission.ReviewsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "reviews.complete", resourceType: "reviews" }), controller.complete);

export default router;
