import { pending } from "./pending.ts";

export const guardiansController = {
  listGuardians: pending("GET /guardians"),
  createGuardian: pending("POST /guardians"),
  getGuardian: pending("GET /guardians/:guardianId"),
  updateGuardian: pending("PATCH /guardians/:guardianId"),
  linkGuardianToPlayer: pending(
    "POST /guardians/:guardianId/players",
  ),
  unlinkGuardianFromPlayer: pending(
    "DELETE /guardians/:guardianId/players/:playerId",
  ),
  getGuardianPlayers: pending(
    "GET /guardians/:guardianId/players",
  ),
  updateContactPreferences: pending(
    "PATCH /guardians/:guardianId/contact-preferences",
  ),
};
