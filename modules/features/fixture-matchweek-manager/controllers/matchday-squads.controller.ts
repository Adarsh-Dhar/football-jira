import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /matchday-squads"),
  create: pending("POST /matchday-squads"),
  get: pending("GET /matchday-squads/:id"),
  update: pending("PATCH /matchday-squads/:id"),
  approve: pending("POST /matchday-squads/:id/approve"),
  reject: pending("POST /matchday-squads/:id/reject"),
};
