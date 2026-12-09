import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /cleaning-schedules"),
  create: pending("POST /cleaning-schedules"),
  get: pending("GET /cleaning-schedules/:id"),
  update: pending("PATCH /cleaning-schedules/:id"),
};
