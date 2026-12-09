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
  requirePlayerAccess,
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/index.ts";

import {
  assessmentCategorySchema,
  assessmentIdParamsSchema,
  compareAssessmentsQuerySchema,
  createAssessmentSchema,
  createAssessmentTemplateSchema,
  playerAssessmentParamsSchema,
  templateIdParamsSchema,
  updateAssessmentSchema,
} from "../schemas/assessments.schemas.ts";
import { paginationQuerySchema } from "../schemas/common.schemas.ts";

import { assessmentsController } from "../controllers/assessments.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/compare",
  requirePermission(AcademyPermission.AssessmentsRead),
  validateQuery(compareAssessmentsQuerySchema),
  auditAccess({
    action: "assessments.compare",
    resourceType: "assessment",
  }),
  assessmentsController.compareResults,
);

router.get(
  "/templates",
  requirePermission(AcademyPermission.AssessmentsRead),
  auditAccess({
    action: "assessments.templates.list",
    resourceType: "assessment_template",
  }),
  assessmentsController.listTemplates,
);

router.post(
  "/templates",
  requirePermission(AcademyPermission.AssessmentsWrite),
  validateBody(createAssessmentTemplateSchema),
  auditMutation({
    action: "assessments.template.create",
    resourceType: "assessment_template",
  }),
  assessmentsController.createTemplate,
);

router.get(
  "/players/:playerId/history",
  requireAnyPermission(
    AcademyPermission.AssessmentsRead,
    AcademyPermission.PlayersRead,
  ),
  validateParams(
    playerAssessmentParamsSchema.pick({
      playerId: true,
    }),
  ),
  requirePlayerAccess(),
  auditAccess({
    action: "assessments.player_history.read",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  assessmentsController.getPlayerHistory,
);

router.post(
  "/players/:playerId/:category",
  requirePermission(AcademyPermission.AssessmentsWrite),
  validateParams(
    playerAssessmentParamsSchema
      .pick({ playerId: true })
      .extend({
        category: assessmentCategorySchema,
      }),
  ),
  requirePlayerAccess(),
  validateBody(createAssessmentSchema.omit({
    playerId: true,
    category: true,
  })),
  auditMutation({
    action: "assessments.category.record",
    resourceType: "player",
    resourceIdParam: "playerId",
  }),
  assessmentsController.recordCategoryAssessment,
);

router.get(
  "/",
  requirePermission(AcademyPermission.AssessmentsRead),
  validateQuery(paginationQuerySchema),
  auditAccess({
    action: "assessments.list",
    resourceType: "assessment",
  }),
  assessmentsController.listAssessments,
);

router.post(
  "/",
  requirePermission(AcademyPermission.AssessmentsWrite),
  validateBody(createAssessmentSchema),
  auditMutation({
    action: "assessments.create",
    resourceType: "assessment",
  }),
  assessmentsController.createAssessment,
);

router.get(
  "/:assessmentId",
  requirePermission(AcademyPermission.AssessmentsRead),
  validateParams(assessmentIdParamsSchema),
  auditAccess({
    action: "assessments.read",
    resourceType: "assessment",
    resourceIdParam: "assessmentId",
  }),
  assessmentsController.getAssessment,
);

router.patch(
  "/:assessmentId",
  requirePermission(AcademyPermission.AssessmentsWrite),
  validateParams(assessmentIdParamsSchema),
  validateBody(updateAssessmentSchema),
  auditMutation({
    action: "assessments.update",
    resourceType: "assessment",
    resourceIdParam: "assessmentId",
  }),
  assessmentsController.updateAssessment,
);

export default router;
