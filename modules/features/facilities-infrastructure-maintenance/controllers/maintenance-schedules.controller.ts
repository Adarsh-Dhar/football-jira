import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /maintenance-schedules"),
  create: pending("POST /maintenance-schedules"),
  get: pending("GET /maintenance-schedules/:id"),
  update: pending("PATCH /maintenance-schedules/:id"),
};
