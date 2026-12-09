import { pending } from "./pending.ts";

export const playersController = {
  listPlayers: pending("GET /players"),
  createPlayer: pending("POST /players"),
  getPlayer: pending("GET /players/:playerId"),
  updatePlayer: pending("PATCH /players/:playerId"),
  updatePlayerStatus: pending(
    "PATCH /players/:playerId/status",
  ),
  getPlayerTeams: pending("GET /players/:playerId/teams"),
  getPlayerHistory: pending(
    "GET /players/:playerId/history",
  ),
  getPlayerDevelopment: pending(
    "GET /players/:playerId/development",
  ),
};
