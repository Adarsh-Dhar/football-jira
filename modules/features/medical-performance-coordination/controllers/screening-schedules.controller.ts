import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /screening-schedules"),
  create: pending("POST /screening-schedules"),
  get: pending("GET /screening-schedules/:id"),
  update: pending("PATCH /screening-schedules/:id"),
};
