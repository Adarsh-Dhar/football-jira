import { pending } from "./pending.ts";

export const teamsController = {
  listTeams: pending("GET /teams"),
  createTeam: pending("POST /teams"),
  getTeam: pending("GET /teams/:teamId"),
  updateTeam: pending("PATCH /teams/:teamId"),
  assignPlayer: pending(
    "POST /teams/:teamId/players",
  ),
  removePlayer: pending(
    "DELETE /teams/:teamId/players/:playerId",
  ),
  assignCoach: pending("POST /teams/:teamId/coaches"),
  removeCoach: pending(
    "DELETE /teams/:teamId/coaches/:coachId",
  ),
  getRoster: pending("GET /teams/:teamId/roster"),
  getTeamHistory: pending(
    "GET /teams/:teamId/history",
  ),
};
