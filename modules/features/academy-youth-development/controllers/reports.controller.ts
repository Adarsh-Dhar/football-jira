import { pending } from "./pending.ts";

export const reportsController = {
  getOverview: pending("GET /reports/overview"),
  getPlayerReport: pending("GET /reports/players"),
  getTeamReport: pending("GET /reports/teams"),
  getAttendanceReport: pending("GET /reports/attendance"),
  getDevelopmentReport: pending(
    "GET /reports/development",
  ),
  getAssessmentReport: pending(
    "GET /reports/assessments",
  ),
  getTrialReport: pending("GET /reports/trials"),
  getRegistrationReport: pending(
    "GET /reports/registrations",
  ),
  getCoachReport: pending("GET /reports/coaches"),
  getProgressionReport: pending(
    "GET /reports/progression",
  ),
};
