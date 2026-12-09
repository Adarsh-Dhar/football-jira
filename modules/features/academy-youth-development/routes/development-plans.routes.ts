import { Router } from "express";

import {
  AcademyPermission,
} from "../policies/permissions.ts";

import {
  auditAccess,
  auditMutation,
  authenticate,
  requireAnyPermission,
  requireClubContext,
  requirePermission,
  validateBody,
  validateQuery,
  validateParams,
} from "../middleware/index.ts";

import {
  completeGoalSchema,
  createDevelopmentPlanSchema,
  createGoalSchema,
  goalParamsSchema,
  planIdParamsSchema,
  recordFeedbackSchema,
  scheduleReviewSchema,
  updateDevelopmentPlanSchema,
  updateGoalSchema,
} from "../schemas/development-plans.schemas.ts";
import { paginationQuerySchema } from "../schemas/common.schemas.ts";

import { developmentPlansController } from "../controllers/development-plans.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requirePermission(AcademyPermission.DevelopmentRead),
  validateQuery(paginationQuerySchema),
  auditAccess({
    action: "development.list",
    resourceType: "development_plan",
  }),
  developmentPlansController.listPlans,
);

router.post(
  "/",
  requirePermission(AcademyPermission.DevelopmentManage),
  validateBody(createDevelopmentPlanSchema),
  auditMutation({
    action: "development.create",
    resourceType: "development_plan",
  }),
  developmentPlansController.createPlan,
);

router.get(
  "/:planId",
  requireAnyPermission(
    AcademyPermission.DevelopmentRead,
    AcademyPermission.PlayersRead,
  ),
  validateParams(planIdParamsSchema),
  auditAccess({
    action: "development.read",
    resourceType: "development_plan",
    resourceIdParam: "planId",
  }),
  developmentPlansController.getPlan,
);

router.patch(
  "/:planId",
  requirePermission(AcademyPermission.DevelopmentManage),
  validateParams(planIdParamsSchema),
  validateBody(updateDevelopmentPlanSchema),
  auditMutation({
    action: "development.update",
    resourceType: "development_plan",
    resourceIdParam: "planId",
  }),
  developmentPlansController.updatePlan,
);

router.post(
  "/:planId/goals",
  requirePermission(AcademyPermission.DevelopmentManage),
  validateParams(planIdParamsSchema),
  validateBody(createGoalSchema),
  auditMutation({
    action: "development.goal.add",
    resourceType: "development_plan",
    resourceIdParam: "planId",
  }),
  developmentPlansController.addGoal,
);

router.patch(
  "/:planId/goals/:goalId",
  requirePermission(AcademyPermission.DevelopmentManage),
  validateParams(goalParamsSchema),
  validateBody(updateGoalSchema),
  auditMutation({
    action: "development.goal.update",
    resourceType: "development_plan",
    resourceIdParam: "planId",
  }),
  developmentPlansController.updateGoal,
);

router.post(
  "/:planId/goals/:goalId/complete",
  requirePermission(AcademyPermission.DevelopmentManage),
  validateParams(goalParamsSchema),
  validateBody(completeGoalSchema),
  auditMutation({
    action: "development.goal.complete",
    resourceType: "development_plan",
    resourceIdParam: "planId",
  }),
  developmentPlansController.completeGoal,
);

router.post(
  "/:planId/reviews",
  requirePermission(AcademyPermission.DevelopmentManage),
  validateParams(planIdParamsSchema),
  validateBody(scheduleReviewSchema),
  auditMutation({
    action: "development.review.schedule",
    resourceType: "development_plan",
    resourceIdParam: "planId",
  }),
  developmentPlansController.scheduleReview,
);

router.post(
  "/:planId/feedback",
  requirePermission(AcademyPermission.DevelopmentManage),
  validateParams(planIdParamsSchema),
  validateBody(recordFeedbackSchema),
  auditMutation({
    action: "development.feedback.record",
    resourceType: "development_plan",
    resourceIdParam: "planId",
  }),
  developmentPlansController.recordFeedback,
);

router.get(
  "/:planId/history",
  requireAnyPermission(
    AcademyPermission.DevelopmentRead,
    AcademyPermission.PlayersRead,
  ),
  validateParams(planIdParamsSchema),
  auditAccess({
    action: "development.history.read",
    resourceType: "development_plan",
    resourceIdParam: "planId",
  }),
  developmentPlansController.getHistory,
);

export default router;
