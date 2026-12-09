import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /matchday-cover"),
  create: pending("POST /matchday-cover"),
  get: pending("GET /matchday-cover/:id"),
  update: pending("PATCH /matchday-cover/:id"),
};
