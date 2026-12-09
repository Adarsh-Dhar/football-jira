import { pending } from "./pending.ts";

export const attendanceController = {
  listAttendance: pending("GET /attendance"),
  recordAttendance: pending("POST /attendance"),
  updateAttendance: pending(
    "PATCH /attendance/:attendanceId",
  ),
  getPlayerHistory: pending(
    "GET /attendance/players/:playerId/history",
  ),
  getTeamSummary: pending(
    "GET /attendance/teams/:teamId/summary",
  ),
  getReport: pending("GET /attendance/report"),
};
