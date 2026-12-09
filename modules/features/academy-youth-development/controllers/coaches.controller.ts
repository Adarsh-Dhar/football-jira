import { pending } from "./pending.ts";

export const coachesController = {
  listCoaches: pending("GET /coaches"),
  createCoach: pending("POST /coaches"),
  getCoach: pending("GET /coaches/:coachId"),
  updateCoach: pending("PATCH /coaches/:coachId"),
  getAssignedTeams: pending(
    "GET /coaches/:coachId/teams",
  ),
  addQualification: pending(
    "POST /coaches/:coachId/qualifications",
  ),
  updateQualification: pending(
    "PATCH /coaches/:coachId/qualifications/:qualificationId",
  ),
};
