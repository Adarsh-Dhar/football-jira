import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /matchday-plans"),
  create: pending("POST /matchday-plans"),
  get: pending("GET /matchday-plans/:id"),
  update: pending("PATCH /matchday-plans/:id"),
  approve: pending("POST /matchday-plans/:id/approve"),
};
