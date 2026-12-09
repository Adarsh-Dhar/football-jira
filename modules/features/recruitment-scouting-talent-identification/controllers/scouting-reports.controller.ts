import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /scouting-reports"),
  create: pending("POST /scouting-reports"),
  get: pending("GET /scouting-reports/:id"),
  update: pending("PATCH /scouting-reports/:id"),
  submit: pending("POST /scouting-reports/:id/submit"),
};
