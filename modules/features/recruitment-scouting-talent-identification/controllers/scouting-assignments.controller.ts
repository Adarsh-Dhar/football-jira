import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /scouting-assignments"),
  create: pending("POST /scouting-assignments"),
  get: pending("GET /scouting-assignments/:id"),
  update: pending("PATCH /scouting-assignments/:id"),
  complete: pending("POST /scouting-assignments/:id/complete"),
};
