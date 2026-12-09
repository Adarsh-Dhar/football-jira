import { pending } from "./pending.ts";

export const assessmentsController = {
  listAssessments: pending("GET /assessments"),
  createAssessment: pending("POST /assessments"),
  getAssessment: pending(
    "GET /assessments/:assessmentId",
  ),
  updateAssessment: pending(
    "PATCH /assessments/:assessmentId",
  ),
  getPlayerHistory: pending(
    "GET /assessments/players/:playerId/history",
  ),
  compareResults: pending(
    "GET /assessments/compare",
  ),
  listTemplates: pending("GET /assessments/templates"),
  createTemplate: pending(
    "POST /assessments/templates",
  ),
  recordCategoryAssessment: pending(
    "POST /assessments/players/:playerId/:category",
  ),
};
